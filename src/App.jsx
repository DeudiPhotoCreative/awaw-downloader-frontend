import React, { useState } from 'react';

// === KUMPULAN SVG ICON & ANIMASI TERINTEGRASI ===
const FolderIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ display: 'inline', marginRight: '8px', verticalAlign: 'middle' }}>
    <path d="M22 19A2 2 0 0 1 20 21H4A2 2 0 0 1 2 19V5A2 2 0 0 1 4 3H9L11 6H20A2 2 0 0 1 22 8V19Z" fill="#F59E0B" />
  </svg>
);

const CuteCameraAnim = () => (
  <div className="cute-bounce" style={{ textAlign: 'center', margin: '15px 0' }}>
    <svg width="64" height="64" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M23 19A2 2 0 0 1 21 21H3A2 2 0 0 1 1 19V8A2 2 0 0 1 3 6H7L9 3H15L17 6H21A2 2 0 0 1 23 8V19Z" fill="#0EA5E9" />
      <circle cx="12" cy="13" r="4" fill="#0F172A" stroke="#38BDF8" strokeWidth="2" />
      <circle cx="12" cy="13" r="1.5" fill="#38BDF8" />
      <circle cx="18" cy="9" r="1" fill="#F8FAFC" />
    </svg>
    <p style={{ color: '#38BDF8', fontWeight: 'bold', margin: '5px 0 0 0', fontSize: '14px' }}>Mencari foto di Drive...</p>
  </div>
);

const CuteDownloadAnim = () => (
  <div className="cute-float" style={{ textAlign: 'center', margin: '15px 0' }}>
    <svg width="64" height="64" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M19 9H15V3H9V9H5L12 16L19 9ZM5 18V20H19V18H5Z" fill="#10B981" />
      <circle cx="17" cy="5" r="2" fill="#F59E0B" className="cute-pulse" />
      <circle cx="7" cy="7" r="1.5" fill="#6366F1" className="cute-pulse" />
    </svg>
    <p style={{ color: '#10B981', fontWeight: 'bold', margin: '5px 0 0 0', fontSize: '14px' }}>Menyimpan foto ke folder...</p>
  </div>
);

function App() {
  const [driveLink, setDriveLink] = useState('');
  const [notes, setNotes] = useState('');

  // State Proses
  const [isScanning, setIsScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState({ current: 0, total: 0, currentFile: '' });
  const [scanResults, setScanResults] = useState({ found: [], notFound: [] });

  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState({ current: 0, total: 0, currentFile: '' });
  const [isDownloadReady, setIsDownloadReady] = useState(false);

  // State Custom Modal Pop-up
  const [modal, setModal] = useState({ isOpen: false, title: '', message: '', type: 'info' });

  const showModal = (title, message, type = 'info') => {
    setModal({ isOpen: true, title, message, type });
  };

  const closeModal = () => {
    setModal({ isOpen: false, title: '', message: '', type: 'info' });
  };

  // === 1. FUNGSI SCAN ===
  const handleScan = async () => {
    if (!driveLink || !notes) {
      showModal('Peringatan', 'Mohon isi link Drive dan daftar nama foto terlebih dahulu!', 'error');
      return;
    }

    const fileList = notes.split(/[\n,]+/).map(item => item.trim()).filter(item => item !== '');

    setIsScanning(true);
    setIsDownloadReady(false);
    setScanResults({ found: [], notFound: [] });
    setScanProgress({ current: 0, total: fileList.length, currentFile: 'Memulai koneksi...' });

    try {
      const response = await fetch('https://awaw-downloader-backend-1bqmlxsws.vercel.app/api/scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ driveLink, fileList })
      });

      const data = await response.json();

      if (data.success) {
        // Simulasi progres scan visual yang halus untuk setiap foto
        for (let i = 1; i <= fileList.length; i++) {
          setScanProgress({
            current: i,
            total: fileList.length,
            currentFile: fileList[i - 1]
          });
          await new Promise(resolve => setTimeout(resolve, 150)); // Efek animasi scan
        }

        setScanResults({ found: data.foundFiles, notFound: data.notFoundFiles });
        setIsScanning(false);

        if (data.foundFiles.length > 0) {
          setIsDownloadReady(true);
          showModal('Scan Selesai!', `Berhasil menemukan ${data.foundFiles.length} foto siap didownload.`, 'success');
        } else {
          showModal('Hasil Kosong', 'Tidak ada foto yang cocok ditemukan di folder Google Drive tersebut.', 'error');
        }
      } else {
        setIsScanning(false);
        showModal('Gagal Scan', data.error || 'Terjadi kesalahan pada sistem.', 'error');
      }
    } catch (error) {
      console.error(error);
      setIsScanning(false);
      showModal('Koneksi Gagal', 'Tidak dapat terhubung ke Server Backend (Port 5000). Pastikan Node.js sudah berjalan.', 'error');
    }
  };

  // === 2. FUNGSI DOWNLOAD ===
  const handleDownload = async () => {
    try {
      const directoryHandle = await window.showDirectoryPicker({ mode: 'readwrite' });

      // Verifikasi Izin Tulis
      const permission = await directoryHandle.queryPermission({ mode: 'readwrite' });
      if (permission !== 'granted') {
        const request = await directoryHandle.requestPermission({ mode: 'readwrite' });
        if (request !== 'granted') {
          showModal('Izin Ditolak', 'Aplikasi membutuhkan izin tulis untuk menyimpan foto ke folder pilihan.', 'error');
          return;
        }
      }

      setIsDownloading(true);
      setDownloadProgress({ current: 0, total: scanResults.found.length, currentFile: 'Meyiapkan folder...' });

      for (let i = 0; i < scanResults.found.length; i++) {
        const file = scanResults.found[i];
        setDownloadProgress({ current: i + 1, total: scanResults.found.length, currentFile: file.name });

        const fileResponse = await fetch(`https://awaw-downloader-backend-1bqmlxsws.vercel.app/api/download/${file.id}`);
        if (!fileResponse.ok) throw new Error(`Gagal mengunduh ${file.name}`);

        const blob = await fileResponse.blob();
        const cleanFileName = file.name.replace(/[/\\?%*:|"<>]/g, '_');

        const fileHandle = await directoryHandle.getFileHandle(cleanFileName, { create: true });
        const writable = await fileHandle.createWritable();
        await writable.write(blob);
        await writable.close();
      }

      setIsDownloading(false);
      showModal('Berhasil Diunduh! 🎉', `Semua (${scanResults.found.length}) foto telah tersimpan dengan aman di komputer Anda.`, 'success');
    } catch (error) {
      console.error(error);
      setIsDownloading(false);
      if (error.name !== 'AbortError') {
        showModal('Gagal Menyimpan', `Terjadi kesalahan: ${error.message || error.name}`, 'error');
      }
    }
  };

  return (
    <>
      {/* CSS INTERNAL UNTUK ANIMASI & STYLING AWAW KUYPIC */}
      <style>{`
        body {
          background-color: #0B131E;
          color: #F8FAFC;
          font-family: 'Inter', 'Poppins', sans-serif;
          margin: 0;
          padding: 0;
        }
        @keyframes bounce {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-10px); }
        }
        @keyframes float {
          0%, 100% { transform: translateY(0) scale(1); }
          50% { transform: translateY(-6px) scale(1.05); }
        }
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.4; }
        }
        .cute-bounce { animation: bounce 1.2s infinite ease-in-out; }
        .cute-float { animation: float 1.8s infinite ease-in-out; }
        .cute-pulse { animation: pulse 1s infinite ease-in-out; }
        
        .custom-input:focus {
          border-color: #0EA5E9 !important;
          outline: none;
          box-shadow: 0 0 0 3px rgba(14, 165, 233, 0.2);
        }
        .btn-hover:hover:not(:disabled) {
          filter: brightness(1.1);
          transform: translateY(-1px);
        }
        .btn-hover:active:not(:disabled) {
          transform: translateY(0px);
        }
      `}</style>

      <div style={{ minHeight: '100vh', padding: '40px 20px', boxSizing: 'border-box' }}>
        <div style={{ maxWidth: '850px', margin: '0 auto' }}>

          {/* HEADER AWAW KUYPIC */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '30px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
              <div style={{ background: '#F8FAFC', color: '#0F172A', fontWeight: '900', padding: '8px 12px', borderRadius: '8px', fontSize: '18px', letterSpacing: '-1px' }}>
                AP
              </div>
              <div>
                <h1 style={{ margin: 0, fontSize: '24px', fontWeight: 'bold' }}>Dashboard | AWAW KuyPic Downloader</h1>
                <p style={{ margin: '4px 0 0 0', color: '#94A3B8', fontSize: '14px' }}>Sistem Sinkronisasi & Unduh Otomatis Hasil Sortir Foto</p>
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', background: '#1E293B', padding: '6px 14px', borderRadius: '20px', border: '1px solid #334155', fontSize: '13px' }}>
              <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#10B981', display: 'inline-block' }} className="cute-pulse"></span>
              <span style={{ color: '#E2E8F0', fontWeight: '600' }}>Live System</span>
            </div>
          </div>

          {/* KARTU UTAMA (MAIN CARD) */}
          <div style={{ background: '#162130', borderRadius: '16px', padding: '30px', border: '1px solid #233348', boxShadow: '0 10px 25px rgba(0,0,0,0.3)' }}>

            <div style={{ borderBottom: '1px solid #233348', paddingBottom: '15px', marginBottom: '25px' }}>
              <h3 style={{ margin: 0, fontSize: '18px', color: '#F8FAFC', display: 'flex', alignItems: 'center' }}>
                <FolderIcon /> Konfigurasi Project & Seleksi
              </h3>
            </div>

            {/* Form Input */}
            <div style={{ marginBottom: '20px' }}>
              <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '600', color: '#CBD5E1' }}>
                1. Tautan Folder Google Drive (Link Drive)
              </label>
              <input
                type="text"
                className="custom-input"
                placeholder="https://drive.google.com/drive/folders/1a2b3c..."
                value={driveLink}
                onChange={(e) => setDriveLink(e.target.value)}
                disabled={isScanning || isDownloading}
                style={{ width: '100%', padding: '14px 16px', background: '#0B131E', border: '1px solid #334155', borderRadius: '10px', color: '#F8FAFC', fontSize: '14px', boxSizing: 'border-box', transition: 'all 0.2s' }}
              />
            </div>

            <div style={{ marginBottom: '25px' }}>
              <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '600', color: '#CBD5E1' }}>
                2. Daftar Nama Foto Terpilih (Hasil Sortir)
              </label>
              <textarea
                rows="5"
                className="custom-input"
                placeholder="Tempel nama foto di sini (satu foto per baris)...&#10;DSC_0014.JPG&#10;DSC_0089.JPG&#10;DSC_0102.JPG"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                disabled={isScanning || isDownloading}
                style={{ width: '100%', padding: '14px 16px', background: '#0B131E', border: '1px solid #334155', borderRadius: '10px', color: '#F8FAFC', fontSize: '14px', boxSizing: 'border-box', resize: 'vertical', transition: 'all 0.2s', fontFamily: 'monospace' }}
              />
            </div>

            {/* TOMBOL SCAN & DOWNLOAD DALAM SATU BARIS */}
            <div style={{ display: 'flex', gap: '15px', flexWrap: 'wrap' }}>
              <button
                onClick={handleScan}
                disabled={isScanning || isDownloading}
                className="btn-hover"
                style={{ flex: 1, minWidth: '200px', padding: '14px 24px', background: '#00B4D8', color: '#0B131E', border: 'none', borderRadius: '10px', fontWeight: 'bold', fontSize: '15px', cursor: (isScanning || isDownloading) ? 'not-allowed' : 'pointer', opacity: (isScanning || isDownloading) ? 0.6 : 1, transition: 'all 0.2s', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
              >
                {isScanning ? '⏳ Memproses Scan...' : '🔍 Scan & Cari Foto'}
              </button>

              <button
                onClick={handleDownload}
                disabled={!isDownloadReady || isDownloading || isScanning}
                className="btn-hover"
                style={{ flex: 1, minWidth: '200px', padding: '14px 24px', background: isDownloadReady ? '#10B981' : '#334155', color: isDownloadReady ? '#0B131E' : '#94A3B8', border: 'none', borderRadius: '10px', fontWeight: 'bold', fontSize: '15px', cursor: (!isDownloadReady || isDownloading || isScanning) ? 'not-allowed' : 'pointer', transition: 'all 0.2s', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
              >
                {isDownloading ? '⏳ Mengunduh File...' : '💾 Download Foto Terpilih'}
              </button>
            </div>

            {/* === ANIMASI LUCU & PROGRESS BAR (SCANNING) === */}
            {isScanning && (
              <div style={{ marginTop: '25px', padding: '20px', background: '#0B131E', borderRadius: '12px', border: '1px solid #1E293B' }}>
                <CuteCameraAnim />
                <div style={{ width: '100%', background: '#1E293B', borderRadius: '10px', height: '12px', overflow: 'hidden', margin: '15px 0 10px 0' }}>
                  <div style={{ width: `${(scanProgress.current / scanProgress.total) * 100}%`, background: '#0EA5E9', height: '100%', transition: 'width 0.2s ease-in-out', borderRadius: '10px' }}></div>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', color: '#94A3B8' }}>
                  <span>Memeriksa: <b style={{ color: '#F8FAFC' }}>{scanProgress.currentFile}</b></span>
                  <span>{scanProgress.current} / {scanProgress.total} Foto</span>
                </div>
              </div>
            )}

            {/* === ANIMASI LUCU & PROGRESS BAR (DOWNLOADING) === */}
            {isDownloading && (
              <div style={{ marginTop: '25px', padding: '20px', background: '#0B131E', borderRadius: '12px', border: '1px solid #1E293B' }}>
                <CuteDownloadAnim />
                <div style={{ width: '100%', background: '#1E293B', borderRadius: '10px', height: '12px', overflow: 'hidden', margin: '15px 0 10px 0' }}>
                  <div style={{ width: `${(downloadProgress.current / downloadProgress.total) * 100}%`, background: '#10B981', height: '100%', transition: 'width 0.2s ease-in-out', borderRadius: '10px' }}></div>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', color: '#94A3B8' }}>
                  <span>Menyimpan: <b style={{ color: '#F8FAFC' }}>{downloadProgress.currentFile}</b></span>
                  <span>{downloadProgress.current} / {downloadProgress.total} Foto</span>
                </div>
              </div>
            )}

            {/* === KOTAK HASIL DATA (SETELAH SCAN SELESAI) === */}
            {!isScanning && scanResults.found.length > 0 && !isDownloading && (
              <div style={{ marginTop: '25px', padding: '16px 20px', background: 'rgba(16, 185, 129, 0.1)', border: '1px solid #10B981', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div>
                  <h4 style={{ margin: '0 0 4px 0', color: '#10B981', fontSize: '15px' }}>✓ Foto Siap Diunduh!</h4>
                  <p style={{ margin: 0, fontSize: '13px', color: '#CBD5E1' }}>Ditemukan {scanResults.found.length} foto valid di Google Drive.</p>
                </div>
                {scanResults.notFound.length > 0 && (
                  <span style={{ fontSize: '12px', background: 'rgba(239, 68, 68, 0.2)', color: '#EF4444', padding: '4px 10px', borderRadius: '20px', fontWeight: 'bold' }}>
                    {scanResults.notFound.length} Gagal Ditemukan
                  </span>
                )}
              </div>
            )}

          </div>
        </div>
      </div>

      {/* === CUSTOM MODAL POP-UP MENARIK === */}
      {modal.isOpen && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(11, 19, 30, 0.8)', backdropFilter: 'blur(5px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: '20px', animation: 'pulse 0.2s ease-out' }}>
          <div style={{ background: '#162130', border: '1px solid #334155', borderRadius: '20px', padding: '30px', maxWidth: '420px', width: '100%', textAlign: 'center', boxShadow: '0 20px 50px rgba(0,0,0,0.5)' }}>

            {/* Icon Modal berdasarkan tipe */}
            <div style={{ width: '60px', height: '60px', borderRadius: '50%', background: modal.type === 'success' ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 15px auto', fontSize: '28px' }}>
              {modal.type === 'success' ? '🎉' : '⚠️'}
            </div>

            <h3 style={{ margin: '0 0 10px 0', fontSize: '20px', color: '#F8FAFC' }}>{modal.title}</h3>
            <p style={{ margin: '0 0 25px 0', fontSize: '14px', color: '#94A3B8', lineHeight: '1.5' }}>{modal.message}</p>

            <button
              onClick={closeModal}
              className="btn-hover"
              style={{ width: '100%', padding: '12px', background: modal.type === 'success' ? '#10B981' : '#0EA5E9', color: '#0B131E', border: 'none', borderRadius: '10px', fontWeight: 'bold', fontSize: '15px', cursor: 'pointer' }}
            >
              Mengerti & Tutup
            </button>
          </div>
        </div>
      )}
    </>
  );
}

export default App;