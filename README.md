<div align="center">

<img src="resources/icon.png" width="96" alt="DuraStack logo">

# DuraStack

**A crash-safe local PHP stack for Windows. Apache, PHP and MariaDB that don't lose your data.**

A modern XAMPP alternative built against the exact failures that corrupt local databases:
killed servers, power cuts, Windows-reserved ports and missing backups.

[![CI](https://github.com/sadeghtaheryfar/DuraStack/actions/workflows/ci.yml/badge.svg)](https://github.com/sadeghtaheryfar/DuraStack/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-6366f1.svg)](LICENSE)
![Platform](https://img.shields.io/badge/platform-Windows%2010%20%7C%2011-14b8a6.svg)
![Electron](https://img.shields.io/badge/Electron-45-47848f.svg)

[Download](https://github.com/sadeghtaheryfar/DuraStack/releases) ·
[Website](https://sadeghtaheryfar.github.io/DuraStack/) ·
[XAMPP error guides](#fix-guides-for-common-xampp-mysql-errors) ·
[فارسی](https://sadeghtaheryfar.github.io/DuraStack/fa/)

<img src="docs/screenshots/dashboard.png" alt="DuraStack dashboard showing MariaDB running, Apache and PHP runtimes and port preflight" width="860">

</div>

## Why DuraStack

If you have ever seen **"Error: MySQL shutdown unexpectedly"** in XAMPP, you know the drill: copy folders around,
delete `ibdata1` on a forum's advice, and hope. Most of those failures come from a few root causes:

| Root cause                                      | What usually happens                                     | What DuraStack does                                                                                |
| ----------------------------------------------- | -------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| The server is killed instead of stopped         | InnoDB and Aria logs are left half-written, tables crash | Graceful `mariadb-admin shutdown`, waits for "Shutdown complete", force-kills only after a timeout |
| Windows shuts down with the server running      | Same corruption, every time the PC is turned off         | Delays Windows shutdown via `query-session-end` until databases are flushed                        |
| Port 3306 is reserved by Hyper-V / WSL / Docker | `Bind on TCP/IP port. Got error: 10013`                  | Port preflight reads `excludedportrange`, names the owner and gives the exact fix                  |
| No backups                                      | One bad crash and the data is gone                       | Automatic daily and before-stop backups with retention, one-click restore                          |
| Crash-prone defaults                            | Small redo logs, weak recovery options                   | Generated `my.ini` with doublewrite, full flush on commit and `aria_recover_options=BACKUP,FORCE`  |

## Features

- **Safe lifecycle**: graceful stop, crash detection on next start, unclean-session warning, single-instance lock, tray mode.
- **Official, verified runtimes**: MariaDB (LTS) and PHP (thread-safe) are downloaded from their official sources and checked against published SHA-256 sums. Apache httpd can be imported from an Apache Lounge ZIP and is verified the same way.
- **Port preflight**: detects ports blocked by WinNAT reservations or another process and suggests a free one.
- **Backups**: per-database gzip dumps, daily schedule, before-stop snapshots, 7 daily / 4 weekly retention, manual backups kept forever, restore into the same or a new database.
- **Health check**: scans the error log for known failure signatures (LSN in the future, crashed tables, privilege tables, page corruption) and runs `mariadb-check` over every database.
- **Databases view**: sizes, table counts and one-click backups.
- **Logs**: live tail of MariaDB and Apache logs.
- **Isolated install**: everything lives in `%LOCALAPPDATA%\DuraStack`, MariaDB listens on `127.0.0.1` only, no Windows services are registered.
- **Dark and light themes**, a clean UI built with React 19 and Tailwind CSS 4.

## Screenshots

| Databases                                                                                             | Backups                                                                                                      |
| ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| <img src="docs/screenshots/databases.png" alt="DuraStack databases page with sizes and table counts"> | <img src="docs/screenshots/backups.png" alt="DuraStack backups page with restore points">                    |
| **Health check**                                                                                      | **Port preflight**                                                                                           |
| <img src="docs/screenshots/health.png" alt="DuraStack health check report">                           | <img src="docs/screenshots/dashboard-preflight.png" alt="DuraStack port preflight detecting reserved ports"> |
| **Settings**                                                                                          | **Light mode**                                                                                               |
| <img src="docs/screenshots/settings.png" alt="DuraStack settings page">                               | <img src="docs/screenshots/dashboard-light.png" alt="DuraStack dashboard in light mode">                     |

## Install

1. Download the latest installer or portable build from [Releases](https://github.com/sadeghtaheryfar/DuraStack/releases).
2. Run it. The build is not code-signed yet, so Windows SmartScreen may show "Windows protected your PC". Click **More info** then **Run anyway**.
3. Open DuraStack, click **Install** next to MariaDB and PHP, import an Apache ZIP from [Apache Lounge](https://www.apachelounge.com/download/), then press **Start**.

Default ports are **3307** (MariaDB) and **8080** (Apache), so DuraStack can run next to an existing XAMPP install. Connect with host `127.0.0.1`, user `root` and an empty password. Put your projects in the `www` folder (**Projects folder** on the dashboard).

> Apache and PHP need the [Microsoft Visual C++ Redistributable](https://learn.microsoft.com/cpp/windows/latest-supported-vc-redist). DuraStack detects when it is missing and tells you.

### Moving from XAMPP

Export your databases from XAMPP (phpMyAdmin or `mysqldump`), then import them into DuraStack:

```bash
mariadb --host=127.0.0.1 --port=3307 --user=root < my-database.sql
```

## Fix guides for common XAMPP MySQL errors

Step-by-step guides, also available in Persian:

- [XAMPP: Error: MySQL shutdown unexpectedly](https://sadeghtaheryfar.github.io/DuraStack/xampp-mysql-shutdown-unexpectedly.html)
- [MySQL port 3306 error 10013 (blocked by Hyper-V / WinNAT)](https://sadeghtaheryfar.github.io/DuraStack/mysql-port-3306-error-10013.html)
- [InnoDB: log sequence number is in the future](https://sadeghtaheryfar.github.io/DuraStack/innodb-log-sequence-number-in-the-future.html)
- [Fatal error: Can't open and lock privilege tables](https://sadeghtaheryfar.github.io/DuraStack/cant-open-and-lock-privilege-tables.html)
- [XAMPP: Apache shutdown unexpectedly, port 80 / 443 in use](https://sadeghtaheryfar.github.io/DuraStack/xampp-apache-port-80-in-use.html)
- [phpMyAdmin #1045: Access denied for user root@localhost](https://sadeghtaheryfar.github.io/DuraStack/phpmyadmin-1045-access-denied-root.html)
- [Table is marked as crashed and should be repaired](https://sadeghtaheryfar.github.io/DuraStack/table-is-marked-as-crashed-and-should-be-repaired.html)

## Development

Requires Node.js 22+ on Windows.

```bash
git clone https://github.com/sadeghtaheryfar/DuraStack.git
cd durastack
npm install
npm run dev
```

| Command                              | Description                                                                                       |
| ------------------------------------ | ------------------------------------------------------------------------------------------------- |
| `npm run dev`                        | Start the app with hot reload (data in `.dev-home`)                                               |
| `npm test`                           | Unit tests                                                                                        |
| `npm run test:integration`           | Real MariaDB lifecycle test: install, start, write, backup, restore, graceful stop, clean restart |
| `npm run lint` / `npm run typecheck` | ESLint and TypeScript checks                                                                      |
| `npm run dist`                       | Build the NSIS installer and portable executable                                                  |
| `npm run site`                       | Build the guide website into `docs/`                                                              |

### Project structure

```
src/
  main/           Electron main process
    core/         Pure, unit-tested logic: ports, configs, retention, diagnostics, release parsing
    services/     MariaDB, Apache, backups, process supervision, port preflight
    stack.ts      Orchestrates services, backups and the scheduler
  preload/        Typed, context-isolated bridge
  renderer/       React UI
  shared/         Types shared by both sides
site/             Static site generator for the guides
tests/            Unit and integration tests
```

## Roadmap

- Automatic Apache download when Apache Lounge allows it
- phpMyAdmin / Adminer one-click install
- Multiple PHP versions per project and virtual hosts
- Code signing and auto-update

## FAQ

**Is DuraStack a fork of XAMPP?**
No. It is written from scratch and is not affiliated with XAMPP or Apache Friends. It uses the official upstream builds of Apache, PHP and MariaDB.

**Can I run it next to XAMPP?**
Yes. It uses its own ports (3307 and 8080) and its own data folder.

**Where is my data?**
In `%LOCALAPPDATA%\DuraStack\data`, with backups in `%LOCALAPPDATA%\DuraStack\backups`.

**What happens if the power goes out?**
No software can stop a power cut, but DuraStack's MariaDB config favors durability (full flush on commit and doublewrite), so InnoDB recovers on the next start. The health check confirms it, and the latest backup is always a click away.

## Contributing

Contributions are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) and the [Code of Conduct](CODE_OF_CONDUCT.md). Security issues: see [SECURITY.md](SECURITY.md).

## Author

Built by **Sadegh Taherifar** ([@sadeghtaheryfar](https://github.com/sadeghtaheryfar)). If DuraStack saved your database, consider giving it a star.

## License

[MIT](LICENSE). Apache httpd, PHP and MariaDB are distributed under their own licenses and are downloaded from their official sources at runtime.
