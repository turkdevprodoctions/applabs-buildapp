import http from 'node:http'
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'

const owner = process.env.GITHUB_OWNER || 'turkdevprodoctions'
const repo = process.env.GITHUB_REPO || 'applabs-buildapp'
let token = process.env.GH_TOKEN || process.env.GITHUB_TOKEN || ''

if (!token) {
  const result = spawnSync('gh', ['auth', 'token'], { encoding: 'utf8' })
  token = result.status === 0 ? result.stdout.trim() : ''
}

const api = 'https://api.github.com'
const headers = () => ({
  Accept: 'application/vnd.github+json',
  Authorization: `Bearer ${token}`,
  'X-GitHub-Api-Version': '2022-11-28',
  'Content-Type': 'application/json',
  'User-Agent': 'AppLabs-Builder',
})

const jobs = new Map()

function send(response, status, body, extraHeaders = {}) {
  response.writeHead(status, {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
    'Cache-Control': 'no-store',
    ...extraHeaders,
  })
  response.end(body)
}

async function githubJson(path, options = {}) {
  const response = await fetch(`${api}${path}`, { ...options, headers: { ...headers(), ...options.headers } })
  const text = await response.text()
  let data = {}
  try { data = text ? JSON.parse(text) : {} } catch { data = { message: text } }
  if (!response.ok) throw new Error(data.message || `GitHub API hatası (${response.status})`)
  return data
}

async function readJson(request) {
  const chunks = []
  let size = 0
  for await (const chunk of request) {
    chunks.push(chunk)
    size += chunk.length
  }
  if (size > 50 * 1024 * 1024) throw new Error('Dosya 50 MB sınırını aşıyor')
  return JSON.parse(Buffer.concat(chunks).toString('utf8'))
}

async function pollJob(jobId) {
  const job = jobs.get(jobId)
  if (!job || job.finished) return
  try {
    const dispatchStartedAt = job.rerunStartedAt || job.startedAt - 10000
    const runs = await githubJson(`/repos/${owner}/${repo}/actions/workflows/build-apk.yml/runs?per_page=20`)
    const run = runs.workflow_runs?.find(item =>
      new Date(item.created_at).getTime() >= dispatchStartedAt
    )
    if (!run) return
    job.run = run
    if (run.status !== 'completed') return
    job.success = run.conclusion === 'success'
    if (!job.success && !job.rerunRequested) {
      job.rerunRequested = true
      job.rerunStartedAt = Date.now()
      await githubJson(`/repos/${owner}/${repo}/actions/runs/${run.id}/rerun-failed-jobs`, { method: 'POST' })
      job.error = 'İlk derleme başarısız oldu, AppLabs otomatik olarak yeniden deniyor'
      return
    }
    if (!job.success) {
      job.finished = true
      job.error = `Derleme iki denemeden sonra başarısız oldu: ${run.conclusion || run.status}`
      return
    }
    job.finished = true
    const artifacts = await githubJson(`/repos/${owner}/${repo}/actions/runs/${run.id}/artifacts?per_page=20`)
    const artifact = artifacts.artifacts?.find(item => item.name.includes(job.requestId))
    if (!artifact) {
      job.error = 'APK artefaktı bulunamadı'
      job.finished = true
      job.success = false
      return
    }
    job.artifactId = artifact.id
  } catch (error) {
    job.error = error.message
  }
}

setInterval(() => {
  for (const jobId of jobs.keys()) pollJob(jobId)
}, 5000)

const server = http.createServer(async (request, response) => {
  if (request.method === 'OPTIONS') {
    send(response, 204, '')
    return
  }

  const url = new URL(request.url, `http://${request.headers.host}`)

  if (request.method === 'GET' && url.pathname === '/api/health') {
    send(response, 200, JSON.stringify({ ok: Boolean(token), owner, repo }))
    return
  }

  if ((request.method === 'POST' || request.method === 'PUT') && url.pathname === '/api/build') {
    if (!token) {
      send(response, 500, JSON.stringify({ error: 'Sunucu GitHub kimlik bilgisine sahip değil' }))
      return
    }
    try {
      const body = await readJson(request)
      const requestId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
      await githubJson(`/repos/${owner}/${repo}/contents/build-inputs/${requestId}/source.zip`, {
        method: 'PUT',
        body: JSON.stringify({
          message: `Upload AppLabs build source ${requestId}`,
          content: body.sourceBase64,
        }),
      })
      await githubJson(`/repos/${owner}/${repo}/actions/workflows/build-apk.yml/dispatches`, {
        method: 'POST',
        body: JSON.stringify({
          ref: 'main',
          inputs: {
            request_id: requestId,
            app_name: body.appName,
            package_name: body.packageName,
            version_name: body.versionName,
            version_code: body.versionCode,
            keystore_password: body.keystorePassword || 'applabs2026',
            key_alias: body.keyAlias || 'applabs',
            key_password: body.keyPassword || 'applabs2026',
          },
        }),
      })
      const job = { requestId, startedAt: Date.now(), finished: false, success: false }
      jobs.set(requestId, job)
      send(response, 202, JSON.stringify({ jobId: requestId }))
    } catch (error) {
      send(response, 500, JSON.stringify({ error: error.message }))
    }
    return
  }

  if (request.method === 'GET' && /^\/api\/build\/[^/]+$/.test(url.pathname)) {
    const jobId = url.pathname.split('/')[3]
    await pollJob(jobId)
    const job = jobs.get(jobId)
    if (!job) {
      send(response, 404, JSON.stringify({ error: 'İş bulunamadı' }))
      return
    }
    send(response, 200, JSON.stringify({
      finished: job.finished,
      success: job.success,
      error: job.error,
      runUrl: job.run?.html_url,
    }))
    return
  }

  if (request.method === 'GET' && url.pathname.endsWith('/download')) {
    const parts = url.pathname.split('/')
    const jobId = parts[3]
    const job = jobs.get(jobId)
    if (!job?.artifactId) {
      send(response, 404, JSON.stringify({ error: 'Artefakt henüz hazır değil' }))
      return
    }
    try {
      const download = await fetch(`${api}/repos/${owner}/${repo}/actions/artifacts/${job.artifactId}/zip`, {
        headers: headers(),
        redirect: 'follow',
      })
      if (!download.ok) throw new Error('Artefakt indirilemedi')
      const buffer = Buffer.from(await download.arrayBuffer())
      send(response, 200, buffer, {
        'Content-Type': 'application/zip',
        'Content-Disposition': 'attachment; filename="applabs-signed-build.zip"',
      })
    } catch (error) {
      send(response, 500, JSON.stringify({ error: error.message }))
    }
    return
  }

  if (request.method === 'GET' || request.method === 'HEAD') {
    const distDir = path.resolve(process.cwd(), 'dist')
    let relativePath = decodeURIComponent(url.pathname)
    if (relativePath === '/') relativePath = '/index.html'
    relativePath = relativePath.replace(/^\/+/, '')
    let filePath = path.resolve(distDir, relativePath)
    if (!filePath.startsWith(distDir)) {
      send(response, 403, 'Forbidden')
      return
    }
    if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      filePath = path.join(distDir, 'index.html')
    }
    if (fs.existsSync(filePath)) {
      const ext = path.extname(filePath).toLowerCase()
      const types = {
        '.html': 'text/html; charset=utf-8',
        '.js': 'text/javascript; charset=utf-8',
        '.css': 'text/css; charset=utf-8',
        '.svg': 'image/svg+xml',
        '.png': 'image/png',
        '.jpg': 'image/jpeg',
        '.jpeg': 'image/jpeg',
        '.ico': 'image/x-icon',
      }
      response.writeHead(200, { 'Content-Type': types[ext] || 'application/octet-stream', 'Cache-Control': 'no-cache' })
      if (request.method === 'HEAD') response.end()
      else fs.createReadStream(filePath).pipe(response)
      return
    }
  }

  send(response, 404, JSON.stringify({ error: 'Bulunamadı' }))
})

const port = Number(process.env.PORT || 4175)
server.listen(port, '0.0.0.0', () => {
  console.log(`AppLabs build server listening on ${port}`)
})
