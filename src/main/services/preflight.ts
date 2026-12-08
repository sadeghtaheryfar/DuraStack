import { createServer } from 'node:net'
import type { PortCheck } from '@shared/types'
import { findExclusion, parseExcludedPortRanges, parseNetstatOwner, winNatFixCommands } from '../core/ports'
import { processName, run } from './process'

function tryBind(port: number): Promise<boolean> {
  return new Promise((resolve) => {
    const srv = createServer()
    srv.once('error', () => resolve(false))
    srv.listen({ port, host: '127.0.0.1', exclusive: true }, () => srv.close(() => resolve(true)))
  })
}

export async function checkPort(port: number): Promise<PortCheck> {
  if (await tryBind(port)) return { port, free: true }
  const [netsh, netstat] = await Promise.all([
    run('netsh', ['interface', 'ipv4', 'show', 'excludedportrange', 'protocol=tcp']).catch(() => undefined),
    run('netstat', ['-ano', '-p', 'TCP']).catch(() => undefined)
  ])
  const exclusion = netsh ? findExclusion(port, parseExcludedPortRanges(netsh.stdout)) : undefined
  const owner = netstat ? parseNetstatOwner(netstat.stdout, port) : undefined
  if (owner) owner.name = await processName(owner.pid)
  return {
    port,
    free: false,
    owner,
    exclusion,
    adminFix: exclusion && !exclusion.administered ? winNatFixCommands(port) : undefined
  }
}

export async function suggestPort(from: number): Promise<number> {
  for (let p = from + 1; p < from + 200; p++) if (await tryBind(p)) return p
  return from
}
