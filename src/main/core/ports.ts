import type { PortExclusion, PortOwner } from '@shared/types'

export function parseExcludedPortRanges(output: string): PortExclusion[] {
  const ranges: PortExclusion[] = []
  for (const line of output.split(/\r?\n/)) {
    const match = /^\s*(\d+)\s+(\d+)\s*(\*)?\s*$/.exec(line)
    if (!match) continue
    ranges.push({ start: Number(match[1]), end: Number(match[2]), administered: match[3] === '*' })
  }
  return ranges
}

export function findExclusion(port: number, ranges: PortExclusion[]): PortExclusion | undefined {
  return ranges.find((r) => port >= r.start && port <= r.end)
}

export function parseNetstatOwner(output: string, port: number): PortOwner | undefined {
  for (const line of output.split(/\r?\n/)) {
    const cols = line.trim().split(/\s+/)
    if (cols.length < 5 || cols[0] !== 'TCP' || cols[3] !== 'LISTENING') continue
    const local = cols[1] ?? ''
    if (local.endsWith(`:${port}`)) return { pid: Number(cols[4]) }
  }
  return undefined
}

export function winNatFixCommands(port: number): string[] {
  return [
    'net stop winnat',
    `netsh int ipv4 add excludedportrange protocol=tcp startport=${port} numberofports=1`,
    'net start winnat'
  ]
}
