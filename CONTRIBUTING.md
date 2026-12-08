# Contributing to StackPilot

Thanks for helping make local development safer.

## Setup

```bash
npm install
npm run dev
```

Development data lives in `.dev-home` inside the repo, so it never touches a real install.

## Before opening a pull request

```bash
npm run lint
npm run typecheck
npm test
npm run test:integration
```

The integration test downloads MariaDB once and runs a real server on port 3317.

## Guidelines

- Keep pure logic in `src/main/core` and cover it with unit tests.
- Never kill MariaDB without trying a graceful shutdown first.
- Validate every IPC payload in `src/main/ipc.ts`.
- Use [Conventional Commits](https://www.conventionalcommits.org/) (`feat:`, `fix:`, `docs:`).
- One focused change per pull request.

## Reporting bugs

Open an issue with your Windows version, the StackPilot version and the relevant lines from the Logs page.
