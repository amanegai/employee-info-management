import { createRequire } from 'module'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const require = createRequire(path.join(__dirname, '..', '_legacy', 'user-manual', 'package.json'))
const puppeteer = require('puppeteer')
const OUT = __dirname
const BASE = 'http://localhost:8081'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function shot(page, name) {
  await page.screenshot({ path: path.join(OUT, `${name}.png`), fullPage: true })
  console.log('OK', name)
}

async function main() {
  const browser = await puppeteer.launch({
    headless: true,
    defaultViewport: { width: 1440, height: 900 },
    args: ['--no-sandbox'],
  })
  const page = await browser.newPage()
  page.on('dialog', async (d) => {
    console.log('dialog', d.message().slice(0, 80))
    await d.dismiss()
  })

  await page.goto(BASE + '/login', { waitUntil: 'networkidle2' })
  await page.type('input[type="text"]', 'admin')
  await page.type('input[type="password"]', 'admin123')
  await Promise.all([
    page.waitForNavigation({ waitUntil: 'networkidle2' }).catch(() => null),
    page.click('button[type="submit"]'),
  ])
  await sleep(1000)

  // Bulk payroll — click exact button class/text
  await page.goto(BASE + '/employees', { waitUntil: 'networkidle2' })
  await sleep(1000)
  const payrollClicked = await page.evaluate(() => {
    const btn = [...document.querySelectorAll('button')].find((b) =>
      (b.textContent || '').includes('給与明細一括送信')
    )
    if (!btn) return false
    btn.click()
    return true
  })
  console.log('payrollClicked', payrollClicked)
  await sleep(1200)
  const hasModal = await page.evaluate(() => !!document.querySelector('.modal.show, .modal.d-block'))
  console.log('hasModal payroll', hasModal)
  await shot(page, '04f-modal-bulk-payroll')
  await page.keyboard.press('Escape')
  await sleep(400)

  // User edit — aria-label contains 編集
  await page.goto(BASE + '/users', { waitUntil: 'networkidle2' })
  await sleep(1000)
  const editClicked = await page.evaluate(() => {
    const btn = document.querySelector('button[aria-label*="編集"], button.user-mgmt-action-edit')
    if (!btn) return false
    btn.click()
    return true
  })
  console.log('userEdit', editClicked)
  await sleep(1000)
  await shot(page, '20c-modal-user-edit')
  await page.keyboard.press('Escape')

  // Meeting room settings
  await page.goto(BASE + '/meeting-rooms', { waitUntil: 'networkidle2' })
  await sleep(1000)
  const settings = await page.evaluate(() => {
    const btn = [...document.querySelectorAll('button')].find((b) =>
      (b.textContent || '').trim() === '設定' || b.classList.contains('meeting-room-toolbar-settings-btn')
    )
    if (!btn) return 'none'
    btn.click()
    return 'clicked'
  })
  console.log('settings', settings)
  await sleep(1000)
  await shot(page, '09c-modal-room-settings')
  await page.keyboard.press('Escape')

  // Assignment cancel followup complete
  await page.goto(BASE + '/assignment-cancel-followups', { waitUntil: 'networkidle2' })
  await sleep(1000)
  const complete = await page.evaluate(() => {
    const btn = [...document.querySelectorAll('button')].find((b) =>
      (b.textContent || '').trim() === '完了'
    )
    if (!btn) return 'none'
    btn.click()
    return 'clicked'
  })
  console.log('followup complete', complete)
  await sleep(800)
  await shot(page, '11b-modal-followup-complete')
  await page.keyboard.press('Escape')

  // Project detail — try open 採用確定 from BP referral if any
  const projects = await page.evaluate(async () => {
    const r = await fetch('/api/projects?page=0&size=20', { credentials: 'include' })
    return r.json()
  })
  const list = projects.content || projects.items || projects || []
  const projId = Array.isArray(list) && list[0]?.id
  if (projId) {
    await page.goto(BASE + `/projects/${projId}`, { waitUntil: 'networkidle2' })
    await sleep(1200)
    // Find button that opens hire modal without confirming
    const hire = await page.evaluate(() => {
      const btn = [...document.querySelectorAll('button')].find((b) =>
        /採用確定/.test(b.textContent || '')
      )
      if (!btn) return 'none'
      btn.click()
      return 'clicked'
    })
    console.log('hire', hire)
    await sleep(1000)
    await shot(page, '06d-modal-confirm-hire')
    await page.keyboard.press('Escape')
  }

  // Employee projects tab assignment cancel modal if cancel button
  const emps = await page.evaluate(async () => {
    const r = await fetch('/api/employees?page=0&size=5', { credentials: 'include' })
    return r.json()
  })
  const elist = emps.content || emps.items || emps || []
  const empId = Array.isArray(elist) && elist[0]?.id
  if (empId) {
    await page.goto(BASE + `/employees/${empId}`, { waitUntil: 'networkidle2' })
    await sleep(800)
    await page.evaluate(() => {
      const tab = [...document.querySelectorAll('button, a, .nav-link')].find((n) =>
        (n.textContent || '').includes('案件')
      )
      tab?.click()
    })
    await sleep(800)
    const cancel = await page.evaluate(() => {
      const btn = [...document.querySelectorAll('button')].find((b) =>
        (b.textContent || '').trim() === '取消'
      )
      if (!btn) return 'none'
      btn.click()
      return 'clicked'
    })
    console.log('assignment cancel modal', cancel)
    await sleep(800)
    if (cancel === 'clicked') {
      await shot(page, '04k-modal-assignment-cancel')
      await page.keyboard.press('Escape')
    }
    // edit assignment
    await page.evaluate(() => {
      const tab = [...document.querySelectorAll('button, a, .nav-link')].find((n) =>
        (n.textContent || '').includes('案件')
      )
      tab?.click()
    })
    await sleep(400)
    const editAsg = await page.evaluate(() => {
      const btn = [...document.querySelectorAll('button')].find((b) =>
        (b.textContent || '').trim() === '編集' && b.closest('.tab-pane, .projects, [class*="project"]')
      ) || [...document.querySelectorAll('button')].find((b) => (b.textContent || '').trim() === '編集')
      if (!btn) return 'none'
      btn.click()
      return 'clicked'
    })
    console.log('assignment edit', editAsg)
    await sleep(800)
    if (editAsg === 'clicked') await shot(page, '04k-modal-assignment-edit')
  }

  await browser.close()
  console.log('done')
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
