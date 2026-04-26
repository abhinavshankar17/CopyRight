import React, { useState, useEffect } from 'react';
import { UploadCloud, Search, Tag, Video, Image as ImageIcon, CheckCircle2, Camera, MessageCircle, RefreshCw, Trash2 } from 'lucide-react';
import api from '../api';

const Library = () => {
  const [assets, setAssets] = useState([]);
  const [isUploading, setIsUploading] = useState(false);
  const [activeTab, setActiveTab] = useState('sync'); // 'upload' or 'sync'
  
  const [uploadData, setUploadData] = useState({
    title: '', owner: '', league: '', team: '', tags: '', event: '', file: null
  });
  
  const [syncData, setSyncData] = useState({ platform: 'instagram', handle: '' });
  const [isSyncing, setIsSyncing] = useState(false);

  useEffect(() => { fetchAssets(); }, []);
  const fetchAssets = async () => { try { const res = await api.get('/assets'); setAssets(res.data); } catch (err) {} };
  
  const handleUpload = async (e) => {
    e.preventDefault();
    setIsUploading(true);
    const formData = new FormData();
    Object.keys(uploadData).forEach(k => formData.append(k, uploadData[k]));
    try { await api.post('/upload-official', formData); fetchAssets(); setUploadData({ title: '', owner: '', league: '', team: '', tags: '', event: '', file: null }); alert('Asset secured in vault.'); } catch (err) { alert('Upload failed'); }
    setIsUploading(false);
  };

  const handleSync = async (e) => {
    e.preventDefault();
    if (!syncData.handle) return;
    setIsSyncing(true);
    
    const formData = new FormData();
    formData.append('platform', syncData.platform);
    formData.append('handle', syncData.handle);
    
    try {
      await api.post('/sync-social', formData);
      fetchAssets();
      setSyncData({ ...syncData, handle: '' });
      alert('Account synced securely.');
    } catch (err) {
      alert('Sync failed');
    }
    setIsSyncing(false);
  };

  const handlePurgeAll = async () => {
    if (!window.confirm("CONFIRM SYSTEM PURGE: Are you sure you want to permanently delete ALL assets from the Vault?")) return;
    try {
      await api.delete('/assets');
      setAssets([]);
    } catch (err) {
      alert('Failed to purge assets');
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      <div className="mb-10">
        <h1 className="text-4xl font-black mb-2 uppercase tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white to-gray-500">The Vault</h1>
        <p className="text-primary font-mono text-sm tracking-widest uppercase">Secure Sports Content Repository</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Sidebar Panel for Data Ingestion */}
        <div className="glass-panel h-fit relative overflow-hidden flex flex-col">
          <div className="absolute -top-20 -right-20 w-40 h-40 bg-primary/10 rounded-full blur-[50px] pointer-events-none"></div>
          
          <div className="flex border-b border-border-main">
            <button 
              onClick={() => setActiveTab('sync')} 
              className={`flex-1 py-4 text-xs font-display tracking-widest uppercase transition-colors ${activeTab === 'sync' ? 'text-primary border-b-2 border-primary bg-primary/5' : 'text-text-sub hover:text-white'}`}
            >
              Auto Sync
            </button>
            <button 
              onClick={() => setActiveTab('upload')} 
              className={`flex-1 py-4 text-xs font-display tracking-widest uppercase transition-colors ${activeTab === 'upload' ? 'text-primary border-b-2 border-primary bg-primary/5' : 'text-text-sub hover:text-white'}`}
            >
              Manual Upload
            </button>
          </div>

          <div className="p-8">
            {activeTab === 'sync' ? (
              <div className="space-y-6 relative z-10 animate-in fade-in slide-in-from-right-4 duration-300">
                <div className="flex items-center gap-4 mb-8">
                  <div className="p-3 bg-secondary/20 rounded-xl border border-secondary/30 shadow-[0_0_15px_rgba(0,230,118,0.3)]">
                    <RefreshCw className="text-secondary" size={28} />
                  </div>
                  <h2 className="text-2xl font-bold uppercase tracking-wider text-text-main">Social Ingestion</h2>
                </div>

                <form onSubmit={handleSync} className="space-y-6">
                  <div>
                    <label className="block text-xs font-display tracking-widest text-text-sub mb-3 uppercase">Target Platform</label>
                    <div className="grid grid-cols-2 gap-4">
                      <button 
                        type="button" 
                        onClick={() => setSyncData({...syncData, platform: 'instagram'})}
                        className={`flex items-center justify-center gap-2 py-3 rounded-xl border transition-all ${syncData.platform === 'instagram' ? 'bg-[#E1306C]/20 border-[#E1306C] text-white shadow-[0_0_15px_rgba(225,48,108,0.3)]' : 'bg-black/20 border-border-main text-text-sub hover:border-white/30'}`}
                      >
                        <Camera size={18} /> <span className="font-mono text-xs">INSTAGRAM</span>
                      </button>
                      <button 
                        type="button" 
                        onClick={() => setSyncData({...syncData, platform: 'twitter'})}
                        className={`flex items-center justify-center gap-2 py-3 rounded-xl border transition-all ${syncData.platform === 'twitter' ? 'bg-[#1DA1F2]/20 border-[#1DA1F2] text-white shadow-[0_0_15px_rgba(29,161,242,0.3)]' : 'bg-black/20 border-border-main text-text-sub hover:border-white/30'}`}
                      >
                        <MessageCircle size={18} /> <span className="font-mono text-xs">TWITTER (X)</span>
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-display tracking-widest text-text-sub mb-2 uppercase">Account Handle</label>
                    <div className="relative">
                      <span className="absolute left-4 top-1/2 -translate-y-1/2 text-text-sub font-mono">@</span>
                      <input 
                        type="text" 
                        className="input-field pl-10" 
                        required 
                        placeholder="realmadrid"
                        value={syncData.handle} 
                        onChange={e => setSyncData({...syncData, handle: e.target.value})} 
                      />
                    </div>
                  </div>

                  <div className="p-4 bg-primary/5 border border-primary/20 rounded-xl">
                    <p className="text-xs font-mono text-primary leading-relaxed uppercase tracking-wider">
                      The Aegis Protocol will connect to the official API and automatically ingest, hash, and protect the 3 most recent media payloads from this account.
                    </p>
                  </div>

                  <button type="submit" disabled={isSyncing} className="w-full btn-primary mt-6 py-4 bg-gradient-to-r from-secondary to-green-400 shadow-[0_0_15px_rgba(0,230,118,0.4)]">
                    {isSyncing ? <RefreshCw size={24} className="animate-spin" /> : <RefreshCw size={24} />}
                    {isSyncing ? 'INGESTING TELEMETRY...' : 'INITIATE AUTO-SYNC'}
                  </button>
                </form>
              </div>
            ) : (
              <div className="space-y-5 relative z-10 animate-in fade-in slide-in-from-left-4 duration-300">
                <div className="flex items-center gap-4 mb-8">
                  <div className="p-3 bg-primary/20 rounded-xl border border-primary/30 shadow-[0_0_15px_rgba(0,240,255,0.3)]">
                    <UploadCloud className="text-primary" size={28} />
                  </div>
                  <h2 className="text-2xl font-bold uppercase tracking-wider text-text-main">Transmit Asset</h2>
                </div>

                <form onSubmit={handleUpload} className="space-y-4">
                  <div>
                    <label className="block text-[10px] font-display tracking-widest text-text-sub mb-1 uppercase">Designation</label>
                    <input type="text" className="input-field py-2" required value={uploadData.title} onChange={e => setUploadData({...uploadData, title: e.target.value})} />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] font-display tracking-widest text-text-sub mb-1 uppercase">League</label>
                      <input type="text" className="input-field py-2" required value={uploadData.league} onChange={e => setUploadData({...uploadData, league: e.target.value})} />
                    </div>
                    <div>
                      <label className="block text-[10px] font-display tracking-widest text-text-sub mb-1 uppercase">Team</label>
                      <input type="text" className="input-field py-2" required value={uploadData.team} onChange={e => setUploadData({...uploadData, team: e.target.value})} />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[10px] font-display tracking-widest text-text-sub mb-1 uppercase">Metadata Tags</label>
                    <input type="text" className="input-field py-2" required placeholder="e.g. goal, final, messi" value={uploadData.tags} onChange={e => setUploadData({...uploadData, tags: e.target.value})} />
                  </div>
                  <div>
                    <label className="block text-[10px] font-display tracking-widest text-text-sub mb-1 uppercase">Media Payload</label>
                    <div className="border-2 border-dashed border-border-main rounded-xl p-4 text-center hover:border-primary/70 transition-all bg-black/20 group">
                      <input type="file" className="hidden" id="file-upload" required onChange={e => setUploadData({...uploadData, file: e.target.files[0]})} />
                      <label htmlFor="file-upload" className="cursor-pointer flex flex-col items-center">
                        <UploadCloud className="text-text-sub mb-2 group-hover:text-primary transition-colors group-hover:scale-110 transform duration-300" size={24} />
                        <span className="text-xs font-mono text-text-main group-hover:text-primary transition-colors">
                          {uploadData.file ? uploadData.file.name : "SELECT PAYLOAD"}
                        </span>
                      </label>
                    </div>
                  </div>
                  <button type="submit" disabled={isUploading} className="w-full btn-primary mt-4 py-3">
                    {isUploading ? <span className="animate-spin">⏳</span> : <CheckCircle2 size={20} />}
                    {isUploading ? 'ENCRYPTING...' : 'SECURE IN VAULT'}
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-2 space-y-8">
          <div className="flex gap-4">
            <div className="relative group flex-1">
              <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-text-sub group-hover:text-primary transition-colors" size={24} />
              <input type="text" placeholder="QUERY VAULT ASSETS..." className="input-field pl-16 py-4 text-lg font-mono uppercase tracking-widest border-border-main hover:border-primary/50 bg-black/40 w-full" />
            </div>
            <button 
              onClick={handlePurgeAll}
              className="px-6 border border-danger/30 bg-black/40 hover:bg-danger/20 hover:border-danger text-danger rounded-xl transition-all flex items-center gap-3 font-mono text-sm tracking-widest uppercase shadow-[inset_0_0_20px_rgba(255,0,85,0.1)] group"
              title="Purge All Assets"
            >
              <Trash2 size={20} className="group-hover:scale-110 transition-transform" /> PURGE VAULT
            </button>
          </div>

          <div className="grid grid-cols-1 gap-5">
            {assets.length === 0 && <div className="text-primary font-mono text-center py-12 tracking-widest animate-pulse">NO ASSETS DETECTED IN VAULT.</div>}
            {assets.map((asset) => (
              <div key={asset._id} className="glass-panel p-5 flex gap-6 group hover:border-primary/50 transition-all cursor-pointer relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-r from-primary/0 via-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
                
                <div className="w-32 h-32 rounded-xl bg-black/60 overflow-hidden border border-border-main flex items-center justify-center shrink-0 shadow-[inset_0_0_20px_rgba(0,0,0,0.8)] relative z-10 group-hover:border-primary/30 transition-colors">
                  {asset.media_type === 'image' && asset.file_url && !asset.file_url.startsWith('gs://') ? (
                    <>
                      <img 
                        src={asset.file_url} 
                        alt={asset.title} 
                        onError={(e) => { e.target.style.display = 'none'; e.target.nextElementSibling.style.display = 'flex'; }}
                        className="w-full h-full object-cover opacity-70 group-hover:opacity-100 transition-opacity" 
                      />
                      <div style={{ display: 'none' }} className="w-full h-full items-center justify-center">
                        <ImageIcon size={40} className="text-secondary/50 group-hover:text-secondary transition-colors" />
                      </div>
                    </>
                  ) : asset.media_type === 'video' ? (
                    <Video size={40} className="text-primary/50 group-hover:text-primary transition-colors" />
                  ) : (
                    <ImageIcon size={40} className="text-secondary/50 group-hover:text-secondary transition-colors" />
                  )}
                </div>
                
                <div className="flex flex-col justify-between py-1 relative z-10 w-full">
                  <div>
                    <div className="flex justify-between items-start">
                      <h3 className="text-xl font-bold uppercase tracking-wider text-text-main group-hover:text-primary transition-colors truncate">{asset.title}</h3>
                      {asset.tags.includes('sync') && (
                        <span className="px-2 py-1 bg-secondary/20 text-secondary text-[10px] font-mono rounded-md border border-secondary/30 flex items-center gap-1">
                          <RefreshCw size={10} /> AUTO-SYNCED
                        </span>
                      )}
                    </div>
                    <p className="text-sm font-mono text-text-sub mt-2">{asset.owner} // {asset.league || 'GLOBAL'}</p>
                    <p className="text-xs text-text-sub opacity-80 mt-1 uppercase tracking-widest bg-white/5 inline-block px-2 py-0.5 rounded">{asset.event}</p>
                  </div>
                  <div className="flex flex-wrap gap-3 mt-4">
                    {asset.tags.map((tag, i) => (
                      <span key={i} className="px-3 py-1 bg-primary/10 rounded-md text-[10px] font-mono text-primary flex items-center gap-2 border border-primary/20">
                        <Tag size={12} /> {tag.toUpperCase()}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Library;
