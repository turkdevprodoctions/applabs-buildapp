import { useEffect, useRef, useState } from 'react'
import JSZip from 'jszip'
import './App.css'

const permissionOptions = [
  ['INTERNET', 'İnternet'],
  ['CAMERA', 'Kamera'],
  ['LOCATION', 'Konum'],
  ['STORAGE', 'Depolama'],
  ['MICROPHONE', 'Mikrofon'],
  ['NOTIFICATIONS', 'Bildirimler'],
]

function arrayBufferToBase64(buffer) {
  const bytes = new Uint8Array(buffer)
  let binary = ''
  const chunkSize = 0x8000
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize))
  }
  return btoa(binary)
}

function Icon({ name, size = 18 }) {
  const icons = {
    grid: <><rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/></>,
    plus: <path d="M12 5v14M5 12h14"/>,
    cube: <><path d="m21 8-9-5-9 5 9 5 9-5Z"/><path d="m3 8 9 5 9-5v8l-9 5-9-5V8Z"/><path d="M12 13v8"/></>,
    clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
    settings: <><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-1.8 1.8-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.6v.2h-2.6V20a1.7 1.7 0 0 0-1-1.6 1.7 1.7 0 0 0-1.9.3l-.1.1L7.6 17l.1-.1a1.7 1.7 0 0 0 .3-1.9A1.7 1.7 0 0 0 6.4 14H6v-2.6h.4A1.7 1.7 0 0 0 8 10.4a1.7 1.7 0 0 0-.3-1.9L7.6 8l1.8-1.8.1.1a1.7 1.7 0 0 0 1.9.3A1.7 1.7 0 0 0 12.4 5V4.8H15V5a1.7 1.7 0 0 0 1 1.6 1.7 1.7 0 0 0 1.9-.3l.1-.1L19.8 8l-.1.1a1.7 1.7 0 0 0-.3 1.9 1.7 1.7 0 0 0 1.6 1H21v2.6h-.4A1.7 1.7 0 0 0 19.4 15Z"/></>,
    moon: <path d="M20.5 14.2A8 8 0 0 1 9.8 3.5 9 9 0 1 0 20.5 14.2Z"/>,
    upload: <><path d="M12 16V4M7 9l5-5 5 5"/><path d="M5 20h14"/></>,
    check: <path d="m5 12 4 4L19 6"/>,
  }
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{icons[name]}</svg>
}

function App() {
  const [activeTab, setActiveTab] = useState('Genel')
  const [dark, setDark] = useState(false)
  const [toast, setToast] = useState('')
  const [logo, setLogo] = useState(null)
  const [splash, setSplash] = useState(null)
  const [permissions, setPermissions] = useState(['INTERNET', 'NOTIFICATIONS'])
  const [builds] = useState(() => Number(localStorage.getItem('applabs-builds') || 0))
  const [htmlFiles, setHtmlFiles] = useState([])
  const [htmlSourceName, setHtmlSourceName] = useState('')
  const [htmlPaste, setHtmlPaste] = useState('')
  const [realBuildStatus, setRealBuildStatus] = useState('')
  const [realBuildRun, setRealBuildRun] = useState(null)
  const [artifactZipUrl, setArtifactZipUrl] = useState('')
  const [realBuildProgress, setRealBuildProgress] = useState(0)
  const [form, setForm] = useState({
    appName: 'AppLabs Pro',
    packageName: 'com.applabs.pro',
    version: '1.0.0',
    versionCode: '1',
  })
  const logoRef = useRef(null)
  const splashRef = useRef(null)
  const htmlZipRef = useRef(null)
  const htmlFolderRef = useRef(null)

  useEffect(() => { document.documentElement.dataset.theme = dark ? 'dark' : 'light' }, [dark])

  const update = (key, value) => setForm(current => ({ ...current, [key]: value }))
  const showToast = (message) => {
    setToast(message)
    window.setTimeout(() => setToast(''), 2600)
  }
  const handleUpload = (event, kind) => {
    const file = event.target.files?.[0]
    if (!file) return
    const url = URL.createObjectURL(file)
    if (kind === 'logo') setLogo(url)
    else setSplash(url)
  }
  const togglePermission = (permission) => {
    setPermissions(current => current.includes(permission) ? current.filter(item => item !== permission) : [...current, permission])
  }
  const handleHtmlZip = async (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    try {
      const zip = await JSZip.loadAsync(await file.arrayBuffer())
      const hasIndex = Object.keys(zip.files).some(name =>
        name === 'index.html' || name.endsWith('/index.html')
      )
      if (!hasIndex) {
        showToast('ZIP içinde index.html bulunmalı')
        return
      }
      setHtmlFiles([file])
      setHtmlSourceName(file.name)
      await startRealBuild([file])
    } catch {
      showToast('Geçerli bir ZIP dosyası seçin')
    }
  }

  const handleHtmlFolder = async (event) => {
    const files = Array.from(event.target.files || [])
    if (!files.length) return
    const indexFile = files.find(file => file.webkitRelativePath.endsWith('/index.html') || file.name === 'index.html')
    if (!indexFile) {
      showToast('Klasörde index.html bulunmalı')
      return
    }
    const zip = new JSZip()
    files.forEach(file => {
      const parts = file.webkitRelativePath.split('/')
      parts.shift()
      const relativePath = parts.join('/') || file.name
      zip.file(relativePath, file)
    })
    setHtmlFiles([zip])
    setHtmlSourceName(`${indexFile.webkitRelativePath.split('/')[0] || 'html-proje'} (klasör)`)
    await startRealBuild([zip])
  }

  const buildApiUrl = import.meta.env.VITE_BUILD_API_URL || (
    window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
      ? window.location.origin
      : 'https://445a2d70-468c-4d9b-93f4-2298e07fd605--4175.westus.adcproxy.io'
  )

  const handleHtmlPaste = async () => {
    if (!htmlPaste.trim()) {
      showToast('HTML kodunu yapıştırın')
      return
    }
    const zip = new JSZip()
    zip.file('index.html', htmlPaste)
    setHtmlFiles([zip])
    setHtmlSourceName('Yapıştırılan HTML')
    await startRealBuild([zip])
  }

  const startRealBuild = async (sourceFiles = htmlFiles) => {
    if (!sourceFiles.length) return
    if (!/^([a-zA-Z][a-zA-Z0-9]*\.){2,}[a-zA-Z][a-zA-Z0-9]*$/.test(form.packageName)) {
      showToast('Geçerli Android paket adı gerekli')
      return
    }
    setRealBuildStatus('HTML projeleri hazırlanıyor...')
    setRealBuildProgress(8)
    try {
      let zipBuffer
      if (sourceFiles[0] instanceof JSZip) {
        zipBuffer = await sourceFiles[0].generateAsync({ type: 'arraybuffer', compression: 'DEFLATE' })
      } else {
        zipBuffer = await sourceFiles[0].arrayBuffer()
      }
      const sourceBase64 = arrayBufferToBase64(zipBuffer)
      setRealBuildStatus('GitHub Actions derleme işi başlatılıyor...')
      setRealBuildProgress(20)
      const response = await fetch(`${buildApiUrl}/api/build`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sourceBase64,
          appName: form.appName,
          packageName: form.packageName,
          versionName: form.version,
          versionCode: form.versionCode,
        }),
      })
      const result = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(result.error || 'Derleme başlatılamadı')
      setRealBuildProgress(42)
      await pollRealBuild(result.jobId)
    } catch (error) {
      setRealBuildStatus('')
      setRealBuildProgress(0)
      showToast(error.message || 'Derleme başlatılamadı')
    }
  }

  const pollRealBuild = async (jobId) => {
    setRealBuildStatus('İmzalama ve APK derlemesi sürüyor...')
    for (let attempt = 0; attempt < 90; attempt += 1) {
      await new Promise(resolve => window.setTimeout(resolve, 5000))
      setRealBuildProgress(Math.min(42 + attempt * 0.6, 92))
      const response = await fetch(`${buildApiUrl}/api/build/${jobId}`)
      if (!response.ok) continue
      const status = await response.json()
      if (status.runUrl) setRealBuildRun({ html_url: status.runUrl })
      if (!status.finished) continue
      if (!status.success) throw new Error(status.error || 'Derleme başarısız')
      setArtifactZipUrl(`${buildApiUrl}/api/build/${jobId}/download`)
      setRealBuildProgress(100)
      setRealBuildStatus('APK, keystore ve SHA256 dosyaları hazır')
      return
    }
    throw new Error('Derleme 7 dakika içinde tamamlanmadı')
  }

  const tabs = ['Genel', 'Logo ve Açılış', 'İzinler', 'Gelişmiş', 'Gerçek Derleme']

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand"><div className="brand-mark"><span>A</span></div><span>AppLabs</span></div>
        <nav>
          <button className="nav-item active"><Icon name="grid" /> Genel Bakış</button>
          <button className="nav-item"><Icon name="plus" /> Yeni Proje</button>
          <button className="nav-item"><Icon name="cube" /> Projelerim</button>
          <button className="nav-item"><Icon name="clock" /> Derleme Geçmişi</button>
        </nav>
        <div className="sidebar-bottom">
          <button className="nav-item"><Icon name="settings" /> Ayarlar</button>
          <div className="account"><div className="avatar">AE</div><div><strong>Ahmet Erdem</strong><span>Ücretsiz plan</span></div></div>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div><p className="eyebrow">Yeni proje</p><h1>APK Oluştur</h1></div>
          <div className="top-actions">
            <button className="icon-button" onClick={() => setDark(value => !value)} aria-label="Temayı değiştir"><Icon name="moon" /></button>
            <button className="outline-button" onClick={() => showToast('Taslak kaydedildi')}>Taslak Kaydet</button>
            <button className="build-button" onClick={() => setActiveTab('Gerçek Derleme')}>APK Derle</button>
          </div>
        </header>

        <div className="quota">
          <div><span className="quota-label">Günlük derleme kotası</span><strong>{3 - builds} / 3 hakkınız kaldı</strong></div>
          <div className="quota-dots">{[0, 1, 2].map(index => <span key={index} className={index < builds ? 'used' : ''} />)}</div>
        </div>

        <section className="workspace">
          <div className="tabs" role="tablist">
            {tabs.map(tab => <button key={tab} role="tab" aria-selected={activeTab === tab} className={activeTab === tab ? 'tab active' : 'tab'} onClick={() => setActiveTab(tab)}>{tab}</button>)}
          </div>

          {activeTab === 'Genel' && (
            <div className="panel-grid">
              <div className="form-column">
                <div className="section-heading"><h2>Uygulama bilgileri</h2><p>APK'nızın kimlik bilgilerini düzenleyin.</p></div>
                <label>Uygulama adı<input value={form.appName} onChange={event => update('appName', event.target.value)} placeholder="Örn. AppLabs Pro" /></label>
                <label>Paket adı<input value={form.packageName} onChange={event => update('packageName', event.target.value)} placeholder="com.sirket.uygulama" /><small>Küçük harf ve noktalardan oluşmalıdır</small></label>
                <div className="field-row">
                  <label>Sürüm<input value={form.version} onChange={event => update('version', event.target.value)} placeholder="1.0.0" /></label>
                  <label>Sürüm kodu<input value={form.versionCode} onChange={event => update('versionCode', event.target.value)} placeholder="1" inputMode="numeric" /></label>
                </div>
              </div>
              <div className="preview-column">
                <div className="phone"><div className="phone-camera" /><div className="phone-screen">{logo ? <img className="phone-logo" src={logo} alt="Logo önizleme" /> : <div className="phone-logo mock-logo">A</div>}<strong>{form.appName || 'Uygulama adı'}</strong><div className="phone-lines"><span /><span /></div></div></div>
                <span className="preview-caption">Uygulama önizleme</span>
              </div>
            </div>
          )}

          {activeTab === 'Logo ve Açılış' && (
            <div className="asset-grid">
              <div className="section-heading full"><h2>Logo ve açılış ekranı</h2><p>PNG veya JPG dosyaları yükleyin.</p></div>
              <UploadCard title="Uygulama logosu" subtitle="512 × 512 px önerilir" image={logo} inputRef={logoRef} onUpload={event => handleUpload(event, 'logo')} />
              <UploadCard title="Açılış ekranı" subtitle="1080 × 1920 px önerilir" image={splash} inputRef={splashRef} onUpload={event => handleUpload(event, 'splash')} />
            </div>
          )}

          {activeTab === 'İzinler' && (
            <div className="permissions-panel">
              <div className="section-heading"><h2>Android izinleri</h2><p>Yalnızca uygulamanızın ihtiyacı olan izinleri seçin.</p></div>
              <div className="permission-list">
                {permissionOptions.map(([key, label]) => (
                  <button className="permission-row" key={key} onClick={() => togglePermission(key)}>
                    <div><strong>{label}</strong><span>android.permission.{key}</span></div>
                    <span className={permissions.includes(key) ? 'switch on' : 'switch'}><i /></span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'Gelişmiş' && (
            <div className="permissions-panel">
              <div className="section-heading"><h2>Derleme seçenekleri</h2><p>Bu sürüm için özel Android ayarları.</p></div>
              <div className="advanced-card"><div><strong>MinSdkVersion</strong><span>En düşük desteklenen Android sürümü</span></div><select defaultValue="24"><option value="21">21 — Android 5.0</option><option value="24">24 — Android 7.0</option><option value="26">26 — Android 8.0</option></select></div>
              <div className="advanced-card"><div><strong>ProGuard</strong><span>Kodu küçült ve karmakarışık hale getir</span></div><span className="switch on"><i /></span></div>
            </div>
          )}

          {activeTab === 'Gerçek Derleme' && (
            <div className="permissions-panel real-build-panel">
              <div className="section-heading">
                <h2>Gerçek APK ve imza anahtarı</h2>
                <p>GitHub Actions üzerinde Android Gradle, release imzası ve keystore üretir.</p>
              </div>

              <div className="html-source-actions">
                <input ref={htmlZipRef} type="file" accept=".zip,application/zip" onChange={handleHtmlZip} hidden />
                <input ref={htmlFolderRef} type="file" accept=".html,.css,.js,.json,.png,.jpg,.jpeg,.svg,.webp" multiple webkitdirectory="" onChange={handleHtmlFolder} hidden />
                <button className="outline-button" onClick={() => htmlZipRef.current?.click()}>HTML ZIP Seç</button>
                <button className="outline-button" onClick={() => htmlFolderRef.current?.click()}>HTML Klasörü Seç</button>
                {htmlSourceName && <span className="source-name">{htmlSourceName}</span>}
              </div>

              <label className="paste-label">HTML kodunu yapıştır
                <textarea
                  className="html-paste"
                  value={htmlPaste}
                  onChange={event => setHtmlPaste(event.target.value)}
                  placeholder={'<!DOCTYPE html>\n<html>\n  <body>Merhaba</body>\n</html>'}
                />
              </label>
              <button className="outline-button paste-build" onClick={handleHtmlPaste}>HTML'den APK Derle</button>

              {realBuildStatus && (
                <div className="real-build-status">
                  <div className="progress-track"><span style={{ width: `${realBuildProgress}%` }} /></div>
                  <strong>{realBuildStatus}</strong>
                  {realBuildRun?.html_url && <a href={realBuildRun.html_url} target="_blank" rel="noreferrer">GitHub Actions logunu aç</a>}
                </div>
              )}
              {artifactZipUrl && (
                <a className="build-button download-build" href={artifactZipUrl}>İmzalı APK, Keystore ve SHA256 İndir</a>
              )}
              <p className="security-note">HTML dosyası seçilir seçilmez derleme otomatik başlar. Keystore sunucu tarafında güvenli varsayılanlarla üretilir.</p>
            </div>
          )}
        </section>
      </main>

      {toast && <div className="toast"><Icon name="check" size={16} />{toast}</div>}
    </div>
  )
}

function UploadCard({ title, subtitle, image, inputRef, onUpload }) {
  return (
    <button className="upload-card" onClick={() => inputRef.current?.click()}>
      <input ref={inputRef} type="file" accept="image/png,image/jpeg" onChange={onUpload} hidden />
      {image ? <img src={image} alt={title} /> : <div className="upload-icon"><Icon name="upload" size={22} /></div>}
      <strong>{title}</strong><span>{subtitle}</span>
    </button>
  )
}

export default App
