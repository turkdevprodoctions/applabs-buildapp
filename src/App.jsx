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
  const [githubOwner, setGithubOwner] = useState(sessionStorage.getItem('applabs-owner') || 'turkdevprodoctions')
  const [githubRepo, setGithubRepo] = useState(sessionStorage.getItem('applabs-repo') || 'applabs-buildapp')
  const [githubToken, setGithubToken] = useState(sessionStorage.getItem('applabs-token') || '')
  const [htmlFiles, setHtmlFiles] = useState([])
  const [htmlSourceName, setHtmlSourceName] = useState('')
  const [realBuildStatus, setRealBuildStatus] = useState('')
  const [realBuildRun, setRealBuildRun] = useState(null)
  const [artifactZipUrl, setArtifactZipUrl] = useState('')
  const [realBuildProgress, setRealBuildProgress] = useState(0)
  const [signing, setSigning] = useState({
    keystorePassword: 'applabs2026',
    keyAlias: 'applabs',
    keyPassword: 'applabs2026',
  })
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
  useEffect(() => { sessionStorage.setItem('applabs-owner', githubOwner) }, [githubOwner])
  useEffect(() => { sessionStorage.setItem('applabs-repo', githubRepo) }, [githubRepo])
  useEffect(() => { sessionStorage.setItem('applabs-token', githubToken) }, [githubToken])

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
      if (!Object.keys(zip.files).includes('index.html')) {
        showToast('ZIP içinde index.html bulunmalı')
        return
      }
      setHtmlFiles([file])
      setHtmlSourceName(file.name)
      showToast('HTML projesi hazır')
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
    showToast('HTML klasörü hazır')
  }

  const githubHeaders = (token) => ({
    Accept: 'application/vnd.github+json',
    Authorization: `Bearer ${token}`,
    'X-GitHub-Api-Version': '2022-11-28',
  })

  const startRealBuild = async () => {
    if (!githubToken.trim()) {
      showToast('GitHub Personal Access Token gerekli')
      return
    }
    if (!htmlFiles.length) {
      showToast('HTML ZIP veya klasörü seçin')
      return
    }
    if (!/^([a-zA-Z][a-zA-Z0-9]*\.){2,}[a-zA-Z][a-zA-Z0-9]*$/.test(form.packageName)) {
      showToast('Geçerli Android paket adı gerekli')
      return
    }
    setRealBuildStatus('Kaynak dosyalar GitHub’a yükleniyor...')
    setRealBuildProgress(8)
    try {
      const owner = githubOwner.trim()
      const repo = githubRepo.trim()
      let zipBuffer
      if (htmlFiles[0] instanceof JSZip) {
        zipBuffer = await htmlFiles[0].generateAsync({ type: 'arraybuffer', compression: 'DEFLATE' })
      } else {
        zipBuffer = await htmlFiles[0].arrayBuffer()
      }
      const requestId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
      const sourceBase64 = arrayBufferToBase64(zipBuffer)
      const contentUrl = `https://api.github.com/repos/${owner}/${repo}/contents/build-inputs/${requestId}/source.zip`
      const upload = await fetch(contentUrl, {
        method: 'PUT',
        headers: { ...githubHeaders(githubToken), 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: `Upload AppLabs build source ${requestId}`,
          content: sourceBase64,
        }),
      })
      if (!upload.ok) {
        const error = await upload.json().catch(() => ({}))
        throw new Error(error.message || 'Kaynak ZIP yüklenemedi')
      }
      setRealBuildProgress(28)
      setRealBuildStatus('GitHub Actions derleme işi başlatılıyor...')
      const dispatchStartedAt = Date.now()
      const dispatch = await fetch(`https://api.github.com/repos/${owner}/${repo}/actions/workflows/build-apk.yml/dispatches`, {
        method: 'POST',
        headers: { ...githubHeaders(githubToken), 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ref: 'main',
          inputs: {
            request_id: requestId,
            app_name: form.appName,
            package_name: form.packageName,
            version_name: form.version,
            version_code: form.versionCode,
            keystore_password: signing.keystorePassword,
            key_alias: signing.keyAlias,
            key_password: signing.keyPassword,
          },
        }),
      })
      if (!dispatch.ok) {
        const error = await dispatch.json().catch(() => ({}))
        throw new Error(error.message || 'Workflow başlatılamadı')
      }
      setRealBuildProgress(42)
      await pollRealBuild(owner, repo, requestId, dispatchStartedAt)
    } catch (error) {
      setRealBuildStatus('')
      setRealBuildProgress(0)
      showToast(error.message || 'Derleme başlatılamadı')
    }
  }

  const pollRealBuild = async (owner, repo, requestId, dispatchStartedAt) => {
    setRealBuildStatus('İmzalama ve APK derlemesi sürüyor...')
    let run = null
    for (let attempt = 0; attempt < 90; attempt += 1) {
      await new Promise(resolve => window.setTimeout(resolve, 5000))
      setRealBuildProgress(Math.min(42 + attempt * 0.6, 92))
      const response = await fetch(
        `https://api.github.com/repos/${owner}/${repo}/actions/workflows/build-apk.yml/runs?per_page=20`,
        { headers: githubHeaders(githubToken) },
      )
      if (!response.ok) continue
      const data = await response.json()
      const candidate = data.workflow_runs?.find(item =>
        new Date(item.created_at).getTime() >= dispatchStartedAt - 10000 &&
        (item.status === 'in_progress' || item.status === 'queued' || item.status === 'completed')
      )
      if (candidate) {
        run = candidate
      }
      if (run?.status === 'completed') break
    }
    if (!run) {
      throw new Error('Derleme işi bulunamadı')
    }
    setRealBuildRun(run)
    if (run.conclusion !== 'success') {
      throw new Error(`Derleme başarısız: ${run.conclusion || run.status}`)
    }
    setRealBuildProgress(96)
    setRealBuildStatus('Artefaktlar hazırlanıyor...')
    const artifactResponse = await fetch(
      `https://api.github.com/repos/${owner}/${repo}/actions/runs/${run.id}/artifacts?per_page=20`,
      { headers: githubHeaders(githubToken) },
    )
    if (!artifactResponse.ok) throw new Error('Artefaktlar alınamadı')
    const artifactData = await artifactResponse.json()
    const artifact = artifactData.artifacts?.find(item => item.name.includes(requestId))
    if (!artifact) throw new Error('APK artefaktı bulunamadı')
    setArtifactZipUrl(`https://api.github.com/repos/${owner}/${repo}/actions/artifacts/${artifact.id}/zip`)
    setRealBuildProgress(100)
    setRealBuildStatus('APK, keystore ve SHA256 dosyaları hazır')
  }

  const downloadArtifact = async () => {
    if (!artifactZipUrl) return
    try {
      const response = await fetch(artifactZipUrl, { headers: githubHeaders(githubToken) })
      if (!response.ok) throw new Error('Dosya indirilemedi')
      const blob = await response.blob()
      const url = URL.createObjectURL(blob)
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = 'applabs-signed-build.zip'
      document.body.appendChild(anchor)
      anchor.click()
      anchor.remove()
      URL.revokeObjectURL(url)
    } catch (error) {
      showToast(error.message)
    }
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

              <div className="real-build-grid">
                <label>GitHub sahibi
                  <input value={githubOwner} onChange={event => setGithubOwner(event.target.value)} />
                </label>
                <label>Depo adı
                  <input value={githubRepo} onChange={event => setGithubRepo(event.target.value)} />
                </label>
              </div>
              <label>Personal Access Token
                <input type="password" value={githubToken} onChange={event => setGithubToken(event.target.value)} placeholder="repo + actions:write izni" />
              </label>

              <div className="html-source-actions">
                <input ref={htmlZipRef} type="file" accept=".zip,application/zip" onChange={handleHtmlZip} hidden />
                <input ref={htmlFolderRef} type="file" accept=".html,.css,.js,.json,.png,.jpg,.jpeg,.svg,.webp" multiple webkitdirectory="" onChange={handleHtmlFolder} hidden />
                <button className="outline-button" onClick={() => htmlZipRef.current?.click()}>HTML ZIP Seç</button>
                <button className="outline-button" onClick={() => htmlFolderRef.current?.click()}>HTML Klasörü Seç</button>
                {htmlSourceName && <span className="source-name">{htmlSourceName}</span>}
              </div>

              <div className="real-build-grid signing-grid">
                <label>Keystore parolası
                  <input type="password" value={signing.keystorePassword} onChange={event => setSigning(current => ({ ...current, keystorePassword: event.target.value }))} />
                </label>
                <label>Anahtar adı
                  <input value={signing.keyAlias} onChange={event => setSigning(current => ({ ...current, keyAlias: event.target.value }))} />
                </label>
                <label>Anahtar parolası
                  <input type="password" value={signing.keyPassword} onChange={event => setSigning(current => ({ ...current, keyPassword: event.target.value }))} />
                </label>
              </div>

              {realBuildStatus && (
                <div className="real-build-status">
                  <div className="progress-track"><span style={{ width: `${realBuildProgress}%` }} /></div>
                  <strong>{realBuildStatus}</strong>
                  {realBuildRun?.html_url && <a href={realBuildRun.html_url} target="_blank" rel="noreferrer">GitHub Actions logunu aç</a>}
                </div>
              )}
              {artifactZipUrl && (
                <button className="build-button download-build" onClick={downloadArtifact}>İmzalı APK, Keystore ve SHA256 İndir</button>
              )}
              {!artifactZipUrl && (
                <button className="build-button" onClick={startRealBuild} disabled={Boolean(realBuildStatus && realBuildProgress > 0 && realBuildProgress < 100)}>
                  Gerçek APK Derle ve İmzala
                </button>
              )}
              <p className="security-note">Token yalnızca bu tarayıcı oturumunda tutulur ve GitHub'a gönderilen ZIP paketinin yanında repoda saklanmaz.</p>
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
