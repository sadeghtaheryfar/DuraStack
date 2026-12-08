# Security Policy

## Supported versions

Only the latest release receives security fixes.

## Reporting a vulnerability

Please do not open a public issue. Use [GitHub private vulnerability reporting](https://github.com/sadeghtaheryfar/stackpilot/security/advisories/new) instead. You will get a response within 7 days.

## Design notes

- MariaDB and Apache bind to `127.0.0.1` only.
- Runtimes are verified against official SHA-256 checksums before they are unpacked.
- The renderer runs sandboxed with context isolation, and every IPC call is validated.
- External links open only for an allowlist of domains.
