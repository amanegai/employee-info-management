/**
 * Capture OA screens + key Bootstrap modals for design docs.
 * Usage: node capture-all.mjs
 * Requires: server at BASE, admin/admin123 with MFA off.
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
const USER = process.env.OA_USER || 'admin'
const PASS = process.env.OA_PASS || 'admin123'

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function shot(page, name) {
  const file = path.join(OUT, `${name}.png`)
  await page.screenshot({ path: file, fullPage: true })
  console.log('OK', name)
  return file
}

async function clickText(page, text, opts = {}) {
  const found = await page.evaluate((t) => {
    const nodes = [...document.querySelectorAll('button, a, .btn, [role="button"]')]
    const el = nodes.find((n) => (n.textContent || '').replace(/\s+/g, ' ').trim().includes(t))
    if (!el) return false
    el.click()
    return true
  }, text)
  if (!found && !opts.optional) console.warn('MISS click', text)
  await sleep(opts.wait || 800)
  return found
}

async function waitModal(page) {
  await page.waitForFunction(
    () => {
      const m = document.querySelector('.modal.show, .modal[style*="display: block"]')
      return !!m
    },
    { timeout: 5000 }
  ).catch(() => null)
  await sleep(400)
}

async function closeModal(page) {
  await page.evaluate(() => {
    const btn =
      document.querySelector('.modal.show .btn-close') ||
      document.querySelector('.modal.show [data-bs-dismiss="modal"]') ||
      [...document.querySelectorAll('.modal.show button')].find((b) =>
        /閉じる|キャンセル|Cancel|閉じる/.test(b.textContent || '')
      )
    if (btn) btn.click()
    else {
      const m = document.querySelector('.modal.show')
      if (m) m.classList.remove('show')
    }
  })
  await sleep(400)
}

async function goto(page, urlPath) {
  await page.goto(BASE + urlPath, { waitUntil: 'networkidle2', timeout: 60000 })
  await sleep(1000)
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true })
  const browser = await puppeteer.launch({
    headless: true,
    defaultViewport: { width: 1440, height: 900 },
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  })
  const page = await browser.newPage()
  page.setDefaultTimeout(30000)

  // Login
  await goto(page, '/login')
  await shot(page, '01-login')
  await page.type('input[name="username"], input#username, input[type="text"]', USER, { delay: 20 })
  await page.type('input[name="password"], input#password, input[type="password"]', PASS, { delay: 20 })
  await Promise.all([
    page.waitForNavigation({ waitUntil: 'networkidle2', timeout: 60000 }).catch(() => null),
    page.click('button[type="submit"], button.btn-primary'),
  ])
  await sleep(1500)
  // If still MFA screen
  const url = page.url()
  if (url.includes('login') || (await page.$('input[name="code"], input#mfaCode'))) {
    await shot(page, '02-login-2fa')
    console.error('MFA still required — aborting after 2fa shot')
    await browser.close()
    process.exit(2)
  }

  await shot(page, '03-mypage')

  const pages = [
    ['/employees', '04-employees'],
    ['/project-match', '05-project-match'],
    ['/projects', '06-projects'],
    ['/bp-help-requests', '07-bp-help'],
    ['/files', '08-files'],
    ['/meeting-rooms', '09-meeting-rooms'],
    ['/employee-status/suggestions', '10-status-suggestions'],
    ['/assignment-cancel-followups', '11-assignment-cancel'],
    ['/clients', '12-clients'],
    ['/client-events', '13-client-events'],
    ['/client-records', '14-client-records'],
    ['/hr-ops', '15-hr-ops'],
    ['/hr-ops/certificate', '16-hr-certificate'],
    ['/hr-ops/application', '16b-hr-application'],
    ['/hr-ops/application-review', '17-hr-application-review'],
    ['/hr-ops/payroll', '18-hr-payroll'],
    ['/hr-ops/client-send', '19-hr-client-send'],
    ['/hr-ops/onboarding', '19b-hr-onboarding-preparing'],
    ['/users', '20-users'],
    ['/admin/audit-logs', '21-audit-logs'],
    ['/admin/master-import', '22-master-import'],
    ['/account/security', '23-account-security'],
  ]

  for (const [p, name] of pages) {
    try {
      await goto(page, p)
      await shot(page, name)
    } catch (e) {
      console.warn('FAIL page', p, e.message)
    }
  }

  // Employee detail + document modals
  await goto(page, '/employees')
  const empHref = await page.evaluate(() => {
    const a = document.querySelector('table a[href*="/employees/"], .employee-row a, a[href^="/employees/"]')
    return a ? a.getAttribute('href') : null
  })
  if (empHref) {
    await goto(page, empHref)
    await shot(page, '04b-employee-detail')
    // 書類出力 dropdown
    const opened = await clickText(page, '書類出力', { optional: true })
    if (opened) {
      await sleep(400)
      if (await clickText(page, '履歴書生成', { optional: true, wait: 1200 })) {
        await waitModal(page)
        await shot(page, '04c-modal-resume')
        await closeModal(page)
      }
      await clickText(page, '書類出力', { optional: true })
      if (await clickText(page, 'アピール文書', { optional: true, wait: 1200 })) {
        await waitModal(page)
        await shot(page, '04d-modal-appeal')
        await closeModal(page)
      }
      await clickText(page, '書類出力', { optional: true })
      if (await clickText(page, '個人情報サマリー', { optional: true, wait: 1200 })) {
        await waitModal(page)
        await shot(page, '04e-modal-personal-summary')
        await closeModal(page)
      }
    }
  }

  // Employee list bulk payroll modal
  await goto(page, '/employees')
  if (await clickText(page, '給与明細一括送信', { optional: true, wait: 1000 })) {
    await waitModal(page)
    await shot(page, '04f-modal-bulk-payroll')
    await closeModal(page)
  }

  // New employee form
  await goto(page, '/employees/new')
  await shot(page, '04g-employee-new')

  // Client detail
  await goto(page, '/clients')
  const clientHref = await page.evaluate(() => {
    const a = document.querySelector('a[href^="/clients/"]')
    return a && !a.getAttribute('href').endsWith('/new') ? a.getAttribute('href') : null
  })
  if (clientHref) {
    await goto(page, clientHref)
    await shot(page, '12b-client-detail')
  }
  await goto(page, '/clients/new')
  await shot(page, '12c-client-new')

  // Project detail + summary modal
  await goto(page, '/projects')
  const projHref = await page.evaluate(() => {
    const a = [...document.querySelectorAll('a[href^="/projects/"]')].find(
      (x) => !x.href.endsWith('/new') && !x.href.includes('/edit')
    )
    return a ? a.getAttribute('href') : null
  })
  if (projHref) {
    await goto(page, projHref)
    await shot(page, '06b-project-detail')
    if (await clickText(page, '案件情報サマリ', { optional: true, wait: 1000 })) {
      await waitModal(page)
      await shot(page, '06c-modal-project-summary')
      await closeModal(page)
    }
    if (await clickText(page, '採用', { optional: true, wait: 800 })) {
      await waitModal(page)
      await shot(page, '06d-modal-confirm-hire')
      await closeModal(page)
    }
  }
  await goto(page, '/projects/new')
  await shot(page, '06e-project-new')

  // Users modal
  await goto(page, '/users')
  if (await clickText(page, '新規ユーザー', { optional: true, wait: 800 })) {
    await waitModal(page)
    await shot(page, '20b-modal-user-create')
    await closeModal(page)
  }

  // Meeting room modals
  await goto(page, '/meeting-rooms')
  if (await clickText(page, '新規会議室', { optional: true, wait: 800 })) {
    await waitModal(page)
    await shot(page, '09b-modal-room-create')
    await closeModal(page)
  }
  if (await clickText(page, '設定', { optional: true, wait: 800 })) {
    await waitModal(page)
    await shot(page, '09c-modal-room-settings')
    await closeModal(page)
  }

  // Notification bell panel
  await goto(page, '/')
  const bell = await page.$('button[aria-label*="通知"], .notification-bell, #notificationBell, button.btn-link')
  // try click bell by title
  await page.evaluate(() => {
    const b = [...document.querySelectorAll('button, a')].find((n) =>
      /通知|ベル|bell/i.test(n.getAttribute('aria-label') || n.title || n.className || '')
    )
    if (b) b.click()
  })
  await sleep(800)
  await shot(page, '03b-notification-panel')

  // Client event / record forms
  await goto(page, '/client-events/new')
  await shot(page, '13b-client-event-new')
  await goto(page, '/client-records/new')
  await shot(page, '14b-client-record-new')

  const index = fs
    .readdirSync(OUT)
    .filter((f) => f.endsWith('.png'))
    .sort()
  fs.writeFileSync(path.join(OUT, 'index.json'), JSON.stringify({ base: BASE, at: new Date().toISOString(), files: index }, null, 2))
  console.log('Done', index.length, 'pngs')
  await browser.close()
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
