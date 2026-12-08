import type { Finding, TableCheck } from '@shared/types'

interface Signature extends Finding {
  pattern: RegExp
}

const SIGNATURES: Signature[] = [
  {
    code: 'port-forbidden',
    pattern: /Bind on TCP\/IP port\. Got error: 10013/,
    severity: 'critical',
    title: 'Port blocked by Windows',
    explanation:
      'Windows reserved this port, usually for Hyper-V, WSL or Docker (WinNAT), so MariaDB is not allowed to listen on it.',
    fix: 'Pick another port in Settings, or reserve the port for yourself with the admin commands shown in Preflight.'
  },
  {
    code: 'port-in-use',
    pattern: /Do you already have another mysqld server running on port/,
    severity: 'critical',
    title: 'Port already in use',
    explanation: 'Another program is already listening on the MariaDB port.',
    fix: 'Stop the other program, or change the MariaDB port in Settings.'
  },
  {
    code: 'lsn-future',
    pattern: /log sequence number \d+ is in the future/,
    severity: 'critical',
    title: 'InnoDB files do not match',
    explanation:
      'The InnoDB data files and redo logs come from different moments. This happens when ibdata1, ib_logfile* or database folders are copied by hand.',
    fix: 'Do not copy engine files. Restore the latest StackPilot backup into a fresh data directory instead.'
  },
  {
    code: 'privilege-tables',
    pattern: /Can't open and lock privilege tables/,
    severity: 'critical',
    title: 'System tables are damaged',
    explanation: 'The mysql.* privilege tables were damaged, usually by a forced kill or power loss.',
    fix: 'StackPilot enables aria_recover_options=BACKUP,FORCE so this repairs itself. If it persists, restore a backup.'
  },
  {
    code: 'table-crashed',
    pattern: /is marked as crashed/,
    severity: 'warning',
    title: 'A table was marked as crashed',
    explanation: 'An Aria or MyISAM table was not closed cleanly.',
    fix: 'Run the health check. Crashed Aria tables are repaired automatically on open.'
  },
  {
    code: 'aria-control',
    pattern: /aria_log_control/,
    severity: 'warning',
    title: 'Aria log control problem',
    explanation: 'The Aria engine could not use its control file. This follows manual copying of aria_log* files.',
    fix: 'Never copy aria_log* between folders. Restore from a backup if tables keep failing.'
  },
  {
    code: 'crash-recovery',
    pattern: /Starting crash recovery from checkpoint/,
    severity: 'info',
    title: 'Recovered from an unclean shutdown',
    explanation: 'MariaDB was not stopped gracefully last time and replayed its redo log.',
    fix: 'Always stop services from StackPilot, or enable service mode so Windows stops MariaDB cleanly.'
  },
  {
    code: 'page-corruption',
    pattern: /Database page corruption on disk or a failed file read/,
    severity: 'critical',
    title: 'Corrupted data page',
    explanation: 'InnoDB read a page whose checksum does not match. The table may be damaged.',
    fix: 'Dump what you can, then restore the affected database from a backup.'
  }
]

export function diagnoseLog(text: string): Finding[] {
  const found: Finding[] = []
  for (const { pattern, ...finding } of SIGNATURES) {
    if (pattern.test(text)) found.push(finding)
  }
  return found
}

export function lastSession(text: string): string {
  const idx = text.lastIndexOf('Starting MariaDB')
  return idx >= 0 ? text.slice(idx) : text
}

export function parseCheckOutput(output: string): TableCheck[] {
  const results: TableCheck[] = []
  let current: TableCheck | undefined
  for (const raw of output.split(/\r?\n/)) {
    const line = raw.trimEnd()
    if (!line) continue
    const ok = /^(\S+\.\S+)\s+OK$/.exec(line)
    if (ok?.[1]) {
      current = undefined
      results.push({ table: ok[1], status: 'OK', ok: true })
      continue
    }
    if (/^\S+\.\S+$/.test(line)) {
      current = { table: line, status: '', ok: true }
      results.push(current)
      continue
    }
    const detail = /^(error|warning|note|status)\s*:\s*(.*)$/i.exec(line.trim())
    if (current && detail) {
      current.status = current.status ? `${current.status}; ${detail[2]}` : (detail[2] ?? '')
      if (detail[1]?.toLowerCase() === 'error') current.ok = false
    }
  }
  return results
}
