import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { BrowserWindow } from 'electron'
import type { Stack } from './stack'
import { mariaTools } from './services/mariadb'
import { run, sleep } from './services/process'

const DEMO_SQL = `
SET SESSION max_recursive_iterations = 100000;
CREATE DATABASE IF NOT EXISTS shop CHARACTER SET utf8mb4;
CREATE TABLE IF NOT EXISTS shop.products (id INT PRIMARY KEY AUTO_INCREMENT, name VARCHAR(120), price DECIMAL(10,2), body TEXT);
CREATE TABLE IF NOT EXISTS shop.orders (id INT PRIMARY KEY AUTO_INCREMENT, product_id INT, qty INT, created_at DATETIME DEFAULT NOW());
CREATE DATABASE IF NOT EXISTS blog CHARACTER SET utf8mb4;
CREATE TABLE IF NOT EXISTS blog.posts (id INT PRIMARY KEY AUTO_INCREMENT, title VARCHAR(200), body MEDIUMTEXT);
CREATE TABLE IF NOT EXISTS blog.comments (id INT PRIMARY KEY AUTO_INCREMENT, post_id INT, body TEXT);
CREATE DATABASE IF NOT EXISTS crm CHARACTER SET utf8mb4;
CREATE TABLE IF NOT EXISTS crm.contacts (id INT PRIMARY KEY AUTO_INCREMENT, name VARCHAR(120), email VARCHAR(190));
TRUNCATE shop.products;
TRUNCATE blog.posts;
TRUNCATE crm.contacts;
INSERT INTO shop.products (name, price, body) WITH RECURSIVE n(seq) AS (SELECT 1 UNION ALL SELECT seq + 1 FROM n WHERE seq < 3000) SELECT CONCAT('Product ', seq), seq * 3.5, REPEAT('lorem ipsum ', 400) FROM n;
INSERT INTO blog.posts (title, body) WITH RECURSIVE n(seq) AS (SELECT 1 UNION ALL SELECT seq + 1 FROM n WHERE seq < 800) SELECT CONCAT('Post ', seq), REPEAT('content ', 2000) FROM n;
INSERT INTO crm.contacts (name, email) WITH RECURSIVE n(seq) AS (SELECT 1 UNION ALL SELECT seq + 1 FROM n WHERE seq < 5000) SELECT CONCAT('Contact ', seq), CONCAT('c', seq, '@example.com') FROM n;
ANALYZE TABLE shop.products, blog.posts, crm.contacts;
`

async function click(win: BrowserWindow, text: string): Promise<void> {
  await win.webContents.executeJavaScript(
    `[...document.querySelectorAll('button')].find(b => b.textContent.trim() === ${JSON.stringify(text)})?.click()`
  )
  await sleep(900)
}

async function shot(win: BrowserWindow, dir: string, name: string): Promise<void> {
  const img = await win.webContents.capturePage()
  writeFileSync(join(dir, `${name}.png`), img.toPNG())
}

export async function runCapture(stack: Stack, win: BrowserWindow, dir: string): Promise<void> {
  mkdirSync(dir, { recursive: true })
  await stack.install('mariadb')
  await stack.install('php')
  await stack.startService('mariadb')
  const tools = mariaTools(stack.runtimes.active('mariadb')!.dir)
  await run(tools.client, [...stack.mariadb.connArgs(), '-e', DEMO_SQL], { timeoutMs: 120000 })
  await stack.backup('daily')
  await stack.backup('manual')
  await sleep(2500)
  await shot(win, dir, 'dashboard')
  await click(win, 'Check')
  await sleep(1500)
  await shot(win, dir, 'dashboard-preflight')
  for (const page of ['Databases', 'Backups', 'Settings', 'Developer']) {
    await click(win, page)
    await sleep(page === 'Developer' ? 2500 : 1200)
    await shot(win, dir, page.toLowerCase())
  }
  await click(win, 'Health')
  await click(win, 'Run health check')
  await sleep(6000)
  await shot(win, dir, 'health')
  await click(win, 'Logs')
  await sleep(1200)
  await shot(win, dir, 'logs')
  await click(win, 'Dashboard')
  await click(win, 'Light mode')
  await sleep(1200)
  await shot(win, dir, 'dashboard-light')
  await click(win, 'Dark mode')
}
