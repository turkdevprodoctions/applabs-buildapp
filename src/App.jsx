import { useEffect, useRef, useState } from 'react'
import './App.css'

const permissionOptions = [
  ['INTERNET', 'İnternet'],
  ['CAMERA', 'Kamera'],
  ['LOCATION', 'Konum'],
  ['STORAGE', 'Depolama'],
  ['MICROPHONE', 'Mikrofon'],
  ['NOTIFICATIONS', 'Bildirimler'],
]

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
  const [progress, setProgress] = useState(0)
  const [building, setBuilding] = useState(false)
  const [logo, setLogo] = useState(null)
  const [splash, setSplash] = useState(null)
  const [permissions, setPermissions] = useState(['INTERNET', 'NOTIFICATIONS'])
  const [builds, setBuilds] = useState(() => Number(localStorage.getItem('applabs-builds') || 0))
  const [form, setForm] = useState({
    appName: 'AppLabs Pro',
    packageName: 'com.applabs.pro',
    version: '1.0.0',
    versionCode: '1',
  })
  const logoRef = useRef(null)
  const splashRef = useRef(null)

  useEffect(() => { document.documentElement.dataset.theme = dark ? 'dark' : 'light' }, [dark])
  useEffect(() => { localStorage.setItem('applabs-builds', String(builds)) }, [builds])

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
  const startBuild = () => {
    if (!form.appName.trim() || !/^([a-zA-Z][a-zA-Z0-9]*\.){2,}[a-zA-Z][a-zA-Z0-9]*$/.test(form.packageName)) {
      showToast('Uygulama adı ve geçerli paket adı gerekli')
      return
    }
    if (builds >= 3) {
      showToast('Günlük 3 derleme hakkınız doldu')
      return
    }
    setBuilding(true)
    setProgress(8)
    let value = 8
    const timer = window.setInterval(() => {
      value = Math.min(value + Math.floor(Math.random() * 12) + 7, 100)
      setProgress(value)
      if (value >= 100) {
        window.clearInterval(timer)
        setBuilds(current => current + 1)
        window.setTimeout(() => setBuilding(false), 300)
        showToast('APK derleme tamamlandı')
      }
    }, 650)
  }

  const tabs = ['Genel', 'Logo ve Açılış', 'İzinler', 'Gelişmiş']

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
            <button className="build-button" onClick={startBuild} disabled={building}>{building ? 'Derleniyor...' : 'APK Derle'}</button>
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
        </section>
      </main>

      {building && <div className="build-toast"><div className="build-ring" style={{ '--progress': `${progress * 3.6}deg` }}><span>{progress}%</span></div><div><strong>APK hazırlanıyor</strong><span>Paketleniyor ve imzalanıyor...</span></div></div>}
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
