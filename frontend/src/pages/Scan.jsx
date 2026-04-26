import React, { useState } from 'react';
import { ScanSearch, AlertTriangle, CheckCircle, Search, FileText, Cpu, Crosshair } from 'lucide-react';
import api from '../api';

const Scan = () => {
  const [file, setFile] = useState(null);
  const [isScanning, setIsScanning] = useState(false);
  const [result, setResult] = useState(null);
  const [geminiVerdict, setGeminiVerdict] = useState(null);
  const [isGeminiAnalyzing, setIsGeminiAnalyzing] = useState(false);

  const handleScan = async () => {
    if (!file) return;
    setIsScanning(true); setResult(null); setGeminiVerdict(null);
    const formData = new FormData(); formData.append('file', file);
    try {
      const res = await api.post('/scan-image', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      setResult(res.data);
    } catch (err) { alert('Scan failed'); }
    setIsScanning(false);
  };

  const runGeminiAnalysis = async () => {
    if (!result) return;
    setIsGeminiAnalyzing(true);
    try {
      const formData = new FormData(); formData.append('scan_id', result.scan_id);
      const res = await api.post('/gemini-analyze', formData);
      setGeminiVerdict(res.data.verdict);
    } catch (err) { alert('Gemini analysis failed'); }
    setIsGeminiAnalyzing(false);
  };

  const downloadReport = async () => {
    if (!result) return;
    try {
      const formData = new FormData();
      formData.append('scan_id', result.scan_id);
      const res = await api.post('/generate-report', formData, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `report_${result.scan_id}.pdf`);
      document.body.appendChild(link);
      link.click();
    } catch (err) { console.error(err); alert('Failed to download report'); }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8 animate-in fade-in duration-700">
      <div className="mb-10 text-center flex flex-col items-center">
        <div className="p-3 bg-primary/10 rounded-2xl mb-6 inline-block border border-primary/20 shadow-[0_0_30px_rgba(0,240,255,0.2)]">
          <Crosshair size={48} className="text-primary animate-[spin_10s_linear_infinite]" />
        </div>
        <h1 className="text-4xl font-black mb-3 uppercase tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white to-gray-500">Deep Scan Engine</h1>
        <p className="text-primary font-mono text-sm tracking-widest uppercase">Cross-reference anomalous data against the Vault</p>
      </div>

      <div className="glass-panel p-10 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-primary/10 rounded-full blur-[80px] pointer-events-none"></div>
        
        <div className="border-2 border-dashed border-border-main rounded-3xl p-16 text-center hover:border-primary/50 transition-all bg-black/40 group relative z-10 cursor-pointer">
          <input type="file" className="hidden" id="scan-upload" onChange={(e) => setFile(e.target.files[0])} />
          <label htmlFor="scan-upload" className="cursor-pointer flex flex-col items-center">
            <div className="p-5 bg-primary/20 text-primary rounded-2xl mb-6 shadow-[0_0_20px_rgba(0,240,255,0.3)] group-hover:scale-110 transition-transform">
              <ScanSearch size={56} />
            </div>
            <h3 className="text-2xl font-bold text-text-main mb-3 uppercase tracking-widest font-display">
              {file ? file.name : "LOAD ANOMALOUS PAYLOAD"}
            </h3>
            <p className="text-text-sub text-sm max-w-lg font-mono">
              Engine algorithm detects localized cropping, aspect shifts, watermarks, hue filtering, and deep-faked neural overlays.
            </p>
          </label>
        </div>

        <div className="mt-10 flex justify-center relative z-10">
          <button onClick={handleScan} disabled={!file || isScanning} className={`btn-primary px-10 py-4 text-xl w-full max-w-md ${(!file || isScanning) && 'opacity-50 grayscale cursor-not-allowed hover:scale-100 hover:shadow-none'}`}>
            {isScanning ? <span className="animate-spin border-4 border-white border-t-transparent rounded-full w-6 h-6" /> : <Search size={24} />}
            {isScanning ? 'INITIATING DEEP SCAN...' : 'COMMENCE SCAN'}
          </button>
        </div>
      </div>

      {result && (
        <div className="space-y-8 animate-in slide-in-from-bottom-8 duration-500">
          <div className={`glass-panel p-8 border-l-8 ${result.status === 'no match' ? 'border-l-secondary shadow-[0_0_30px_rgba(0,230,118,0.1)]' : 'border-l-danger shadow-[0_0_30px_rgba(255,0,85,0.15)]'}`}>
            <div className="flex items-start justify-between">
              <div>
                <div className="flex items-center gap-4 mb-4">
                  {result.status === 'no match' ? <CheckCircle className="text-secondary drop-shadow-[0_0_10px_rgba(0,230,118,0.8)]" size={36} /> : <AlertTriangle className="text-danger drop-shadow-[0_0_10px_rgba(255,0,85,0.8)]" size={36} />}
                  <h2 className="text-4xl font-black uppercase tracking-wider">{result.status}</h2>
                </div>
                {result.status !== 'no match' && (
                  <p className="text-text-sub font-mono uppercase tracking-widest">
                    MATCH FOUND IN VAULT: <span className="font-bold text-text-main">{result.matched_asset}</span>
                  </p>
                )}
              </div>
              <div className="text-right">
                <div className="text-xs font-mono text-text-sub mb-2 uppercase tracking-widest">Confidence Index</div>
                <div className={`text-6xl font-black font-display tracking-tighter ${result.confidence > 80 ? 'text-danger drop-shadow-[0_0_15px_rgba(255,0,85,0.5)]' : result.confidence > 50 ? 'text-warning drop-shadow-[0_0_15px_rgba(255,214,0,0.5)]' : 'text-secondary drop-shadow-[0_0_15px_rgba(0,230,118,0.5)]'}`}>
                  {result.confidence.toFixed(1)}%
                </div>
              </div>
            </div>
          </div>

          {/* AI Inspection Module */}
          <div className="glass-panel p-8 bg-gradient-to-br from-[#9D00FF]/10 to-transparent border border-[#9D00FF]/30 relative overflow-hidden">
            <div className="absolute -right-20 -top-20 w-64 h-64 bg-[#9D00FF]/20 rounded-full blur-[80px]"></div>
            <div className="flex items-center justify-between mb-6 relative z-10">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-[#9D00FF]/20 rounded-xl">
                  <Cpu className="text-[#9D00FF]" size={28} />
                </div>
                <h3 className="text-2xl font-bold uppercase tracking-widest text-[#9D00FF] drop-shadow-[0_0_10px_rgba(157,0,255,0.5)]">Neural AI Inspection</h3>
              </div>
              {!geminiVerdict && (
                <button onClick={runGeminiAnalysis} disabled={isGeminiAnalyzing} className="px-6 py-3 bg-[#9D00FF] hover:bg-[#8A00E6] text-white rounded-xl font-bold uppercase tracking-widest transition-all shadow-[0_0_15px_rgba(157,0,255,0.4)]">
                  {isGeminiAnalyzing ? 'ANALYZING MATRIX...' : 'ENGAGE NEURAL NET'}
                </button>
              )}
            </div>

            {geminiVerdict ? (
              <div className="p-6 bg-black/60 rounded-2xl border border-[#9D00FF]/40 text-text-main font-mono leading-loose shadow-[inset_0_0_20px_rgba(0,0,0,0.5)] relative z-10 text-lg">
                {geminiVerdict}
              </div>
            ) : (
              <p className="text-sm font-mono text-text-sub uppercase tracking-widest relative z-10">Engage Gemini Neural Net to detect structural anomalies, deep-faked logos, or score manipulation.</p>
            )}
          </div>

          <div className="flex justify-end pt-4">
            <button onClick={downloadReport} className="btn-secondary py-4 px-8 text-lg hover:shadow-[0_0_15px_rgba(0,240,255,0.2)]">
              <FileText size={24} /> EXPORT TELEMETRY LOG
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default Scan;
