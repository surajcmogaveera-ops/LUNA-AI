import { useEffect, useState } from 'react';
import { jsPDF } from 'jspdf';
import { CloudUpload, Download, FileJson, FileSpreadsheet, FileText, Plus } from 'lucide-react';
import type { MissionReport } from '../../types/mission.ts';
import { getAccessToken } from '../../lib/firebase.ts';
import { uploadReportToDrive } from '../../lib/drive.ts';
import { TruthBadge } from '../common/TruthBadge.tsx';

interface MissionReportsViewProps {
  onNotify: (msg: string, tone?: 'info' | 'error') => void;
}

export function MissionReportsView({ onNotify }: MissionReportsViewProps) {
  const [reports, setReports] = useState<MissionReport[]>([]);
  const [selectedId, setSelectedId] = useState<string>('');
  const [reportType, setReportType] = useState<MissionReport['reportType']>('complete-brief');
  const [customTitle, setCustomTitle] = useState('');
  const [generating, setGenerating] = useState(false);
  const [driveConfirmOpen, setDriveConfirmOpen] = useState(false);
  const [uploadingDrive, setUploadingDrive] = useState(false);

  useEffect(() => {
    fetch('/api/v1/reports')
      .then((r) => r.json())
      .then((d: { reports: MissionReport[] }) => {
        setReports(d.reports ?? []);
        if (d.reports?.[0]) setSelectedId(d.reports[0].id);
      })
      .catch(() => {});
  }, []);

  const active = reports.find((r) => r.id === selectedId) ?? reports[0];

  const handleGenerate = async () => {
    setGenerating(true);
    try {
      const res = await fetch('/api/v1/reports/mission-brief', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reportType, title: customTitle || undefined }),
      });
      const data = (await res.json()) as { report: MissionReport };
      if (!res.ok) throw new Error('Report generation failed');
      setReports((prev) => [data.report, ...prev]);
      setSelectedId(data.report.id);
      setCustomTitle('');
      onNotify('Generated traceable mission brief.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Report generation failed', 'error');
    } finally {
      setGenerating(false);
    }
  };

  const handleExportPdf = (rep: MissionReport) => {
    const doc = new jsPDF({ unit: 'pt', format: 'letter' });
    let y = 48;
    const addBlock = (heading: string, body: string) => {
      if (y > 700) {
        doc.addPage();
        y = 48;
      }
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.text(heading, 44, y);
      y += 15;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      const lines = doc.splitTextToSize(body, 520) as string[];
      doc.text(lines, 44, y);
      y += lines.length * 13 + 12;
    };

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(15);
    doc.text(rep.title, 44, y);
    y += 18;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.text(`Mission: ${rep.missionIdentifier} | Generated: ${rep.generatedAt} | Modes: ${rep.dataModes.join(', ')}`, 44, y);
    y += 24;

    addBlock('1. Executive Summary', rep.executiveSummary);
    addBlock('2. Lunar Terrain Evidence', rep.terrainSummary);
    addBlock('3. Solar Activity Evidence', rep.solarSummary);
    addBlock('4. Orbital Conjunction Evidence', rep.orbitalSummary);
    addBlock('5. Tabletop Rover Operations', rep.roverSummary);
    addBlock('6. PRELIMINARY AI Interpretations', rep.aiInterpretations);
    addBlock('7. Limitations & Missing Information', [...rep.limitations, ...rep.missingInformation].join('\n- '));
    addBlock('8. Referenced Knowledge Documents', rep.references.join('\n- '));

    doc.save(`${rep.id}.pdf`);
    onNotify('Downloaded Mission Brief PDF.');
  };

  const handleExportJson = (rep: MissionReport) => {
    const blob = new Blob([JSON.stringify(rep, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${rep.id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportCsv = (rep: MissionReport) => {
    const rows = [
      ['Field', 'Value'],
      ['Title', rep.title],
      ['Mission', rep.missionIdentifier],
      ['GeneratedAt', rep.generatedAt],
      ['ExecutiveSummary', rep.executiveSummary],
      ['TerrainSummary', rep.terrainSummary],
      ['SolarSummary', rep.solarSummary],
      ['OrbitalSummary', rep.orbitalSummary],
      ['RoverSummary', rep.roverSummary],
      ['Limitations', rep.limitations.join(' | ')],
    ];
    const csv = rows.map((r) => r.map((v) => JSON.stringify(v)).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${rep.id}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleConfirmDriveUpload = async () => {
    if (!active) return;
    setUploadingDrive(true);
    try {
      const markdownContent = [
        `# ${active.title}`,
        `Mission: ${active.missionIdentifier} | Generated: ${active.generatedAt}`,
        `Data Modes: ${active.dataModes.join(', ')}`,
        `\n## Executive Summary\n${active.executiveSummary}`,
        `\n## Lunar Terrain Evidence\n${active.terrainSummary}`,
        `\n## Solar Activity Evidence\n${active.solarSummary}`,
        `\n## Orbital Conjunction Evidence\n${active.orbitalSummary}`,
        `\n## Tabletop Rover\n${active.roverSummary}`,
        `\n## PRELIMINARY AI Interpretation\n${active.aiInterpretations}`,
        `\n## Limitations\n- ${active.limitations.join('\n- ')}`,
        `\n## Missing Information\n- ${active.missingInformation.join('\n- ')}`,
      ].join('\n');

      const res = await uploadReportToDrive({
        filename: `${active.missionIdentifier}_${active.id}.md`,
        content: markdownContent,
        mimeType: 'text/markdown',
      });
      onNotify(`Saved report "${res.name}" to Google Drive.`);
      setDriveConfirmOpen(false);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Google Drive upload failed', 'error');
    } finally {
      setUploadingDrive(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0a1424] p-4">
        <div>
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-sky-600 dark:text-cyan-400" />
            <h1 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
              Mission Report Generator & Export Studio
            </h1>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Generate traceable evidence briefs preserving independent domain boundaries, truth labels, and missing-data disclosures.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={reportType}
            onChange={(e) => setReportType(e.target.value as MissionReport['reportType'])}
            className="rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#050b16] px-2.5 py-1.5 text-xs"
          >
            <option value="complete-brief">Complete Mission Brief</option>
            <option value="mission-overview">Mission Overview</option>
            <option value="terrain">Lunar Terrain Summary</option>
            <option value="solar">Solar Activity Summary</option>
            <option value="orbital">Orbital Conjunction Summary</option>
            <option value="rover">Tabletop Rover Report</option>
          </select>
          <input
            type="text"
            value={customTitle}
            onChange={(e) => setCustomTitle(e.target.value)}
            placeholder="Optional report title..."
            className="rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#050b16] px-2.5 py-1.5 text-xs"
          />
          <button
            type="button"
            disabled={generating}
            onClick={handleGenerate}
            className="inline-flex items-center gap-1.5 rounded bg-sky-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-sky-700 dark:bg-cyan-500 dark:text-slate-950"
          >
            <Plus className="h-3.5 w-3.5" />
            {generating ? 'Building...' : 'Generate Report'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Saved Reports List */}
        <div className="rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0a1424] p-3 space-y-2 max-h-[540px] overflow-y-auto">
          <div className="font-mono text-[10px] uppercase tracking-wider text-slate-500 px-1">
            Generated Briefs ({reports.length})
          </div>
          {reports.length === 0 ? (
            <p className="p-2 text-xs text-slate-500">Click Generate Report to compile a traceable mission brief.</p>
          ) : (
            reports.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setSelectedId(r.id)}
                className={`w-full rounded border p-2.5 text-left text-xs ${
                  r.id === active?.id
                    ? 'border-sky-600 bg-sky-50 dark:border-cyan-400 dark:bg-cyan-950/30'
                    : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/40'
                }`}
              >
                <div className="font-semibold text-slate-900 dark:text-slate-100">{r.title}</div>
                <div className="mt-1 font-mono text-[10px] text-slate-500">
                  {r.missionIdentifier} · {new Date(r.generatedAt).toISOString().slice(0, 19)}Z
                </div>
              </button>
            ))
          )}
        </div>

        {/* Report Preview & Export */}
        <div className="lg:col-span-2 rounded border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0a1424] p-5 space-y-4">
          {active ? (
            <>
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
                <div>
                  <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">{active.title}</h2>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5 font-mono text-[11px] text-slate-500">
                    <span>{active.missionIdentifier}</span>
                    <span>·</span>
                    <span>{active.generatedAt}</span>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleExportPdf(active)}
                    className="inline-flex items-center gap-1 rounded bg-sky-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-sky-700"
                  >
                    <Download className="h-3.5 w-3.5" /> PDF
                  </button>
                  <button
                    type="button"
                    onClick={() => handleExportCsv(active)}
                    className="inline-flex items-center gap-1 rounded border border-slate-300 dark:border-slate-700 px-2.5 py-1.5 text-xs"
                  >
                    <FileSpreadsheet className="h-3.5 w-3.5" /> CSV
                  </button>
                  <button
                    type="button"
                    onClick={() => handleExportJson(active)}
                    className="inline-flex items-center gap-1 rounded border border-slate-300 dark:border-slate-700 px-2.5 py-1.5 text-xs"
                  >
                    <FileJson className="h-3.5 w-3.5" /> JSON
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (!getAccessToken()) {
                        onNotify('Sign in with Google & grant Drive scopes in Settings before exporting to Drive.', 'error');
                        return;
                      }
                      setDriveConfirmOpen(true);
                    }}
                    className="inline-flex items-center gap-1 rounded border border-emerald-500/50 bg-emerald-500/10 px-2.5 py-1.5 text-xs text-emerald-700 dark:text-emerald-300"
                  >
                    <CloudUpload className="h-3.5 w-3.5" /> Save to Drive
                  </button>
                </div>
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <div className="font-mono text-[10px] uppercase text-slate-500">Executive Summary</div>
                  <p className="mt-1 text-slate-700 dark:text-slate-200">{active.executiveSummary}</p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="rounded border border-slate-200 dark:border-slate-800 p-3">
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-semibold">Lunar Terrain</span>
                      <TruthBadge mode="SAMPLE" compact />
                    </div>
                    <p className="text-slate-600 dark:text-slate-300">{active.terrainSummary}</p>
                  </div>
                  <div className="rounded border border-slate-200 dark:border-slate-800 p-3">
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-semibold">Solar Activity</span>
                      <TruthBadge mode={(active.dataModes[1] as 'LIVE' | 'HISTORICAL') ?? 'LIVE'} compact />
                    </div>
                    <p className="text-slate-600 dark:text-slate-300">{active.solarSummary}</p>
                  </div>
                  <div className="rounded border border-slate-200 dark:border-slate-800 p-3">
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-semibold">Orbital Events</span>
                      <TruthBadge mode="HISTORICAL" compact />
                    </div>
                    <p className="text-slate-600 dark:text-slate-300">{active.orbitalSummary}</p>
                  </div>
                  <div className="rounded border border-slate-200 dark:border-slate-800 p-3">
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-semibold">Tabletop Rover Hardware</span>
                      <TruthBadge mode={(active.dataModes[3] as 'LIVE' | 'SIMULATED') ?? 'SIMULATED'} compact />
                    </div>
                    <p className="text-slate-600 dark:text-slate-300">{active.roverSummary}</p>
                  </div>
                </div>

                <div className="rounded border border-rose-500/30 bg-rose-500/5 p-3">
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-semibold">AI Interpretations</span>
                    <TruthBadge mode="PRELIMINARY" compact />
                  </div>
                  <p className="text-slate-700 dark:text-slate-200">{active.aiInterpretations}</p>
                </div>

                <div className="rounded border border-amber-500/30 bg-amber-500/5 p-3">
                  <div className="font-mono text-[10px] uppercase text-amber-700 dark:text-amber-300 mb-1">
                    Explicit Limitations & Missing Information
                  </div>
                  <ul className="list-disc pl-4 space-y-0.5 text-slate-600 dark:text-slate-300">
                    {active.limitations.map((l, i) => (
                      <li key={`lim-${i}`}>{l}</li>
                    ))}
                    {active.missingInformation.map((m, i) => (
                      <li key={`mis-${i}`}>Missing: {m}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </>
          ) : (
            <div className="py-12 text-center text-xs text-slate-500">
              No report selected. Click <strong>Generate Report</strong> above to create a PDF/CSV/JSON mission brief.
            </div>
          )}
        </div>
      </div>

      {/* Explicit Confirmation Modal before Google Drive Mutation */}
      {driveConfirmOpen && active && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4">
          <div className="max-w-md w-full rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0a1424] p-5 space-y-3 shadow-xl">
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
              Confirm Google Drive Upload
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              You are about to create a new Markdown report file in your Google Drive account:
              <br />
              <code className="mt-1 inline-block text-sky-700 dark:text-cyan-400">
                {active.missionIdentifier}_{active.id}.md
              </code>
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDriveConfirmOpen(false)}
                className="rounded border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={uploadingDrive}
                onClick={handleConfirmDriveUpload}
                className="rounded bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-700"
              >
                {uploadingDrive ? 'Uploading...' : 'Confirm & Save to Drive'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
