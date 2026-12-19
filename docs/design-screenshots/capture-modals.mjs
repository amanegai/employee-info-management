/**
 * Supplemental: detail pages + modals via API ids + session cookie from login.
 */
import { createRequire } from 'module'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const require = createRequire(
  path.join(__dirname, '..', '_legacy', 'user-manual', 'package.json')
)
const puppeteer = require('puppeteer')

const OUT = __dirname
const BASE = process.env.OA_BASE || 'http://localhost:8081'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function shot(page, name) {
  await page.screenshot({ path: path.join(OUT, `${name}.png`), fullPage: true })
  console.log('OK', name)
}

async function login(page) {
  await page.goto(BASE + '/login', { waitUntil: 'networkidle2' })
  await page.type('input[type="text"], input[name="username"]', 'admin', { delay: 10 })
  await page.type('input[type="password"]', 'admin123', { delay: 10 })
  await Promise.all([
    page.waitForNavigation({ waitUntil: 'networkidle2' }).catch(() => null),
    page.click('button[type="submit"]'),
  ])
  await sleep(1200)
}

async function apiGet(page, apiPath) {
  return page.evaluate(async (p) => {
    const r = await fetch(p, { credentials: 'include' })
    if (!r.ok) return { ok: false, status: r.status }
    return { ok: true, data: await r.json() }
  }, apiPath)
}

async function clickContains(page, text) {
  return page.evaluate((t) => {
    const nodes = [...document.querySelectorAll('button, a, .dropdown-item, .btn, [role="menuitem"]')]
    const el = nodes.find((n) => (n.textContent || '').replace(/\s+/g, '').includes(t.replace(/\s+/g, '')))
    if (!el) return false
    el.click()
    return true
  }, text)
}

async function waitModal(page) {
  await page.waitForFunction(
    () => !!document.querySelector('.modal.show, .modal.d-block, .modal[style*="display: block"]'),
    { timeout: 8000 }
  ).catch(() => null)
  await sleep(600)
}

async function closeModal(page) {
  await page.evaluate(() => {
    const close =
      document.querySelector('.modal.show .btn-close') ||
      document.querySelector('.modal.show [data-bs-dismiss="modal"]') ||
      [...document.querySelectorAll('.modal.show button')].find((b) =>
        /閉じる|キャンセル/.test(b.textContent || '')
      )
    close?.click()
  })
  await sleep(500)
}

async function main() {
  const browser = await puppeteer.launch({
    headless: true,
    defaultViewport: { width: 1440, height: 900 },
    args: ['--no-sandbox'],
  })
  const page = await browser.newPage()
  await login(page)

  const employees = await apiGet(page, '/api/employees?page=0&size=5')
  const projects = await apiGet(page, '/api/projects?page=0&size=5')
  const clients = await apiGet(page, '/api/clients?page=0&size=5')

  const empList = employees.data?.content || employees.data?.items || employees.data || []
  const projList = projects.data?.content || projects.data?.items || projects.data || []
  const clientList = clients.data?.content || clients.data?.items || clients.data || []

  const empId = Array.isArray(empList) ? empList[0]?.id : null
  const projId = Array.isArray(projList) ? projList[0]?.id : null
  const clientId = Array.isArray(clientList) ? clientList[0]?.id : null
  console.log({ empId, projId, clientId, empOk: employees.ok, projOk: projects.ok, clientOk: clients.ok })

  // Employees list — open bulk payroll properly
  await page.goto(BASE + '/employees', { waitUntil: 'networkidle2' })
  await sleep(1000)
  await shot(page, '04-employees')
  if (await clickContains(page, '給与明細一括送信')) {
    await waitModal(page)
    await shot(page, '04f-modal-bulk-payroll')
    await closeModal(page)
  }

  if (empId) {
    await page.goto(BASE + `/employees/${empId}`, { waitUntil: 'networkidle2' })
    await sleep(1200)
    await shot(page, '04b-employee-detail')

    // 書類出力
    await clickContains(page, '書類出力')
    await sleep(400)
    if (await clickContains(page, '履歴書')) {
      await waitModal(page)
      await shot(page, '04c-modal-resume')
      await closeModal(page)
    }
    await clickContains(page, '書類出力')
    await sleep(400)
    if (await clickContains(page, 'アピール')) {
      await waitModal(page)
      await shot(page, '04d-modal-appeal')
      await closeModal(page)
    }
    await clickContains(page, '書類出力')
    await sleep(400)
    if (await clickContains(page, '個人情報')) {
      await waitModal(page)
      await shot(page, '04e-modal-personal-summary')
      await closeModal(page)
    }

    // Edit form + photo modal
    await page.goto(BASE + `/employees/${empId}/edit`, { waitUntil: 'networkidle2' })
    await sleep(1000)
    await shot(page, '04h-employee-edit')
    if (await clickContains(page, '写真')) {
      await waitModal(page)
      await shot(page, '04i-modal-employee-photo')
      await closeModal(page)
    }
  }

  if (clientId) {
    await page.goto(BASE + `/clients/${clientId}`, { waitUntil: 'networkidle2' })
    await sleep(1000)
    await shot(page, '12b-client-detail')
  }

  if (projId) {
    await page.goto(BASE + `/projects/${projId}`, { waitUntil: 'networkidle2' })
    await sleep(1200)
    await shot(page, '06b-project-detail')
    if (await clickContains(page, '案件情報サマリ')) {
      await waitModal(page)
      await shot(page, '06c-modal-project-summary')
      await closeModal(page)
    }
    // Try open 採用確定 if button exists
    if (await clickContains(page, '採用確定')) {
      await waitModal(page)
      await shot(page, '06d-modal-confirm-hire')
      await closeModal(page)
    } else if (await clickContains(page, '採用')) {
      await waitModal(page)
      await shot(page, '06d-modal-confirm-hire')
      await closeModal(page)
    }
  }

  // Meeting settings
  await page.goto(BASE + '/meeting-rooms', { waitUntil: 'networkidle2' })
  await sleep(800)
  if (await clickContains(page, '設定')) {
    await waitModal(page)
    await shot(page, '09c-modal-room-settings')
    await closeModal(page)
  }

  // Assignment cancel followup complete modal if any row
  await page.goto(BASE + '/assignment-cancel-followups', { waitUntil: 'networkidle2' })
  await sleep(800)
  if (await clickContains(page, '完了')) {
    await waitModal(page)
    await shot(page, '11b-modal-followup-complete')
    await closeModal(page)
  }

  // Users edit modal — click 編集 on first row
  await page.goto(BASE + '/users', { waitUntil: 'networkidle2' })
  await sleep(800)
  if (await clickContains(page, '編集')) {
    await waitModal(page)
    await shot(page, '20c-modal-user-edit')
    await closeModal(page)
  }

  // MFA screen screenshot: temporarily cannot without re-enabling — keep old 02

  // Projects tab assignment edit from employee detail if has assignments
  if (empId) {
    await page.goto(BASE + `/employees/${empId}`, { waitUntil: 'networkidle2' })
    await sleep(800)
    await clickContains(page, '案件')
    await sleep(600)
    await shot(page, '04j-employee-projects-tab')
    if (await clickContains(page, '編集')) {
      await waitModal(page)
      await shot(page, '04k-modal-assignment-edit')
      await closeModal(page)
    }
  }

  const files = fs.readdirSync(OUT).filter((f) => f.endsWith('.png')).sort()
  fs.writeFileSync(path.join(OUT, 'index.json'), JSON.stringify({ at: new Date().toISOString(), files }, null, 2))
  console.log('Done supplemental', files.length)
  await browser.close()
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
