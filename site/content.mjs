export const SITE = {
  url: 'https://sadeghtaheryfar.github.io/stackpilot',
  repo: 'https://github.com/sadeghtaheryfar/stackpilot',
  releases: 'https://github.com/sadeghtaheryfar/stackpilot/releases',
  author: 'Sadegh Taherifar',
  authorUrl: 'https://github.com/sadeghtaheryfar'
}

const winnat = `net stop winnat
netsh int ipv4 add excludedportrange protocol=tcp startport=3306 numberofports=1
net start winnat`

export const GUIDES = [
  {
    slug: 'xampp-mysql-shutdown-unexpectedly',
    lang: 'en',
    pair: 'fa/xampp-mysql-shutdown-unexpectedly',
    title: 'Fix "Error: MySQL shutdown unexpectedly" in XAMPP (2026 guide)',
    description:
      'Step-by-step fix for the XAMPP "MySQL shutdown unexpectedly" error on Windows: read the real cause in mysql_error.log, free a blocked port 3306, repair crashed tables and recover without losing data.',
    keywords: 'xampp mysql shutdown unexpectedly, xampp mysql not starting, mysql shutdown unexpectedly windows 11, xampp mariadb error, fix xampp mysql',
    h1: 'Fix “Error: MySQL shutdown unexpectedly” in XAMPP',
    lead:
      'The XAMPP control panel shows the same message for at least five different problems. The fix depends on the real cause, and the cause is always written in one file. This guide shows how to read it and fix each case without destroying your databases.',
    steps: [
      {
        h: '1. Back up the data folder before you touch anything',
        p: 'Stop MySQL in XAMPP, then copy the whole <code>C:\\xampp\\mysql\\data</code> folder somewhere safe. Many popular “fixes” replace files inside this folder. If one goes wrong, this copy is the only way back.'
      },
      {
        h: '2. Read the real error',
        p: 'Click <b>Logs → mysql_error.log</b> in the control panel, or open <code>C:\\xampp\\mysql\\data\\mysql_error.log</code>, and scroll to the very bottom. The lines marked <code>[ERROR]</code> just before <code>Aborting</code> tell you which section below applies.'
      },
      {
        h: '3. “Bind on TCP/IP port. Got error: 10013” or “another mysqld server running on port 3306”',
        p: 'Something else owns port 3306. It is either another MySQL service, or Windows itself: Hyper-V, WSL and Docker reserve port ranges through WinNAT, and those ranges often include 3306. Check with <code>netsh interface ipv4 show excludedportrange protocol=tcp</code>. If 3306 is inside a range, run these commands in an <b>Administrator</b> terminal to take the port back:',
        code: winnat
      },
      {
        h: '4. “Can\'t open and lock privilege tables” or “Index for table \'db\' is corrupt”',
        p: 'The <code>mysql.db</code> privilege table (Aria engine) was damaged by a forced stop or a power cut. Add <code>aria_recover_options=BACKUP,FORCE</code> under <code>[mysqld]</code> in <code>my.ini</code>, so MariaDB repairs it automatically on start. Then run <code>mysqlcheck -u root --all-databases --check</code> to confirm everything else is fine.'
      },
      {
        h: '5. “log sequence number … is in the future”',
        p: 'Your InnoDB files no longer match each other. This almost always happens after someone copies <code>ibdata1</code>, <code>ib_logfile*</code> or <code>aria_log*</code> from the <code>backup</code> folder. Do not keep copying files. Start the server read-only with <code>innodb_force_recovery</code>, dump every database with <code>mysqldump</code>, then import the dumps into a fresh data folder. See the dedicated guide for the exact steps.'
      },
      {
        h: '6. The server starts, then dies when you open a specific table',
        p: 'One table is corrupt. Usually it is a cache or session table that held large rows. If the table is disposable (a Laravel <code>cache</code> table, for example), drop and recreate it. For real data, dump the database while skipping that table, then restore the table from a backup.'
      },
      {
        h: '7. Stop it from happening again',
        p: 'Always stop MySQL from the panel before shutting Windows down. Raise <code>innodb_buffer_pool_size</code> and <code>innodb_log_file_size</code> from the tiny XAMPP defaults (16M / 5M). Take scheduled dumps. Or use a stack that does all of this for you.'
      }
    ],
    faq: [
      {
        q: 'Is it safe to replace the data folder with the backup folder?',
        a: 'Only partially. Copying ibdata1 or the aria_log files from the backup folder mixes engine files from different moments and can make InnoDB report log sequence numbers in the future. Prefer dumping and re-importing your databases.'
      },
      {
        q: 'Why does MySQL work after a reboot and then fail again?',
        a: 'Hyper-V and WSL pick their reserved port ranges at boot. Some boots include port 3306 and some do not. Reserving 3306 with netsh excludedportrange fixes it permanently.'
      },
      {
        q: 'Will I lose my databases?',
        a: 'Not if you back up the data folder first and recover by dumping and re-importing. Data is usually lost by the repair attempts, not by the original crash.'
      }
    ]
  },
  {
    slug: 'mysql-port-3306-error-10013',
    lang: 'en',
    pair: 'fa/mysql-port-3306-error-10013',
    title: 'MySQL port 3306 blocked: error 10013 and Windows reserved ports (WinNAT)',
    description:
      'Why MySQL or MariaDB fails with "Bind on TCP/IP port. Got error: 10013" on Windows 10/11 even though nothing uses port 3306, and how to reserve the port permanently with netsh.',
    keywords: 'mysql error 10013, port 3306 blocked windows, excludedportrange 3306, winnat mysql, hyper-v port 3306, wsl mysql port',
    h1: 'Port 3306 blocked: error 10013 and Windows reserved ports',
    lead:
      '<code>netstat</code> shows nothing on 3306, yet MySQL refuses to start with error 10013 (“an attempt was made to access a socket in a way forbidden by its access permissions”). The port is not in use. Windows has reserved it.',
    steps: [
      {
        h: 'Why it happens',
        p: 'When Hyper-V, WSL 2, Docker Desktop or Windows Sandbox is installed, the WinNAT service reserves blocks of TCP ports at boot. Programs cannot bind to ports inside these blocks, and the blocks move between reboots. This is why MySQL can work one day and fail the next.'
      },
      {
        h: 'Confirm it',
        p: 'Run this command and look for a range that contains 3306 (for example <code>3257 3356</code>):',
        code: 'netsh interface ipv4 show excludedportrange protocol=tcp'
      },
      {
        h: 'Fix it permanently',
        p: 'Open PowerShell or CMD <b>as Administrator</b>. Stop WinNAT, add your own reservation for 3306, then start WinNAT again. Ranges marked with <code>*</code> are administered exclusions: they stay yours across reboots, and your program can still use them.',
        code: winnat
      },
      {
        h: 'Alternative: change the port',
        p: 'If you cannot use an admin terminal, set <code>port=</code> to a free port (check the list first) in both the <code>[client]</code> and <code>[mysqld]</code> sections of <code>my.ini</code>, then update your application’s <code>.env</code>.'
      }
    ],
    faq: [
      {
        q: 'Does reserving the port break WSL or Docker?',
        a: 'No. WinNAT just picks other ports for its dynamic ranges.'
      },
      {
        q: 'Do I need to do this for Apache on port 80 too?',
        a: 'Only if the excludedportrange list contains 80 or 443. The same command works with startport=80.'
      }
    ]
  },
  {
    slug: 'innodb-log-sequence-number-in-the-future',
    lang: 'en',
    pair: 'fa/innodb-log-sequence-number-in-the-future',
    title: 'InnoDB "log sequence number is in the future": safe recovery for XAMPP and MariaDB',
    description:
      'Recover from the InnoDB error "log sequence number is in the future" without losing data: read-only start with innodb_force_recovery, mysqldump, and a clean re-import.',
    keywords: 'log sequence number is in the future, innodb force recovery xampp, ibdata1 corrupted, mariadb lsn in the future, recover mysql data xampp',
    h1: '“Log sequence number is in the future”: safe recovery',
    lead:
      'This error means InnoDB’s data files and redo logs come from different moments. It is serious, but the data is usually still there. The rule is simple: get the data out with a dump, and stop editing engine files.',
    steps: [
      {
        h: '1. Snapshot first',
        p: 'Stop MySQL, then copy the whole data folder. Every step below can be retried from this copy.'
      },
      {
        h: '2. Start read-only',
        p: 'Start the server once with forced recovery as a command-line option, so it never ends up in <code>my.ini</code> by accident. Begin with level 1 and only go up if it still refuses to start. Level 6 skips the redo log entirely.',
        code: 'mysqld --defaults-file=C:\\xampp\\mysql\\bin\\my.ini --standalone --innodb-force-recovery=1'
      },
      {
        h: '3. Dump every database',
        p: 'Dump each database to its own file, so one broken table does not stop the rest. If a table crashes the server, add <code>--ignore-table=db.table</code> and dump the others.',
        code: 'mysqldump -u root --routines --skip-lock-tables mydb > mydb.sql'
      },
      {
        h: '4. Rebuild on a clean data folder',
        p: 'Stop the server and rename the old data folder (keep it). Create a fresh one, start normally, then import each dump. Compare table counts with the originals.'
      },
      {
        h: '5. Raise the defaults while you are here',
        p: 'XAMPP ships with <code>innodb_buffer_pool_size=16M</code> and <code>innodb_log_file_size=5M</code>. Large imports can crash with values that small. 512M and 128M are reasonable on any modern PC.'
      }
    ],
    faq: [
      {
        q: 'Can I just delete ib_logfile0 and ib_logfile1?',
        a: 'Only after a verified clean shutdown. After a crash, deleting the redo logs throws away committed transactions and can corrupt tables. Dump first.'
      },
      {
        q: 'Which innodb_force_recovery level should I use?',
        a: 'The lowest one that lets the server start. Levels 4 and above can permanently damage data if you keep writing, so use them only to dump.'
      }
    ]
  },
  {
    slug: 'cant-open-and-lock-privilege-tables',
    lang: 'en',
    pair: 'fa/cant-open-and-lock-privilege-tables',
    title: 'Fix MariaDB "Can\'t open and lock privilege tables" (mysql.db is corrupt)',
    description:
      'MariaDB or XAMPP MySQL will not start because "Index for table db is corrupt" or "Can\'t open and lock privilege tables". Why Aria system tables break and how to repair them safely.',
    keywords: "can't open and lock privilege tables, index for table db is corrupt, mysql.db corrupt, aria table crashed xampp, aria_recover_options",
    h1: '“Can’t open and lock privilege tables”: repair mysql.db',
    lead:
      'The server reaches “ready”, then aborts because a system table in the <code>mysql</code> database is damaged. Your own databases are usually fine. Only the user and privilege tables need repair.',
    steps: [
      {
        h: 'Why Aria tables break',
        p: 'MariaDB stores <code>mysql.db</code>, <code>mysql.user</code> and the other privilege tables in the Aria engine. Aria depends on <code>aria_log_control</code> and <code>aria_log.*</code> in the data folder. Forced kills, power cuts, or copying those files from another folder leave the tables marked as crashed, or as coming from “another system”.'
      },
      {
        h: 'Let the server repair itself',
        p: 'Add the line below under <code>[mysqld]</code> in <code>my.ini</code>. On the next start, MariaDB backs up and repairs any crashed Aria table instead of aborting.',
        code: 'aria_recover_options=BACKUP,FORCE'
      },
      {
        h: 'Repair from SQL once it runs',
        p: 'When the server is up, repair the system tables and reload the privileges:',
        code: 'REPAIR TABLE mysql.db, mysql.tables_priv, mysql.proxies_priv;\nFLUSH PRIVILEGES;'
      },
      {
        h: 'Never copy aria_log files between folders',
        p: 'The control file stores a transaction counter. Copying an older one makes every table that was changed afterwards look corrupt again on the next start. That causes the endless “repair, restart, broken again” loop.'
      }
    ],
    faq: [
      {
        q: 'Did I lose my users and passwords?',
        a: 'If REPAIR reports rows removed from mysql.db, some database-level grants were lost. Recreate them with GRANT. Your application data is not affected.'
      }
    ]
  },
  {
    slug: 'fa/xampp-mysql-shutdown-unexpectedly',
    lang: 'fa',
    pair: 'xampp-mysql-shutdown-unexpectedly',
    title: 'رفع ارور MySQL shutdown unexpectedly در زمپ (XAMPP) | راهنمای کامل',
    description:
      'آموزش قدم به قدم رفع خطای Error: MySQL shutdown unexpectedly در زمپ روی ویندوز: پیدا کردن علت واقعی در mysql_error.log، آزاد کردن پورت 3306، تعمیر جدول‌های خراب و برگرداندن دیتابیس بدون از دست رفتن اطلاعات.',
    keywords: 'رفع ارور mysql در زمپ, mysql shutdown unexpectedly زمپ, اجرا نشدن mysql در xampp, مشکل mysql زمپ ویندوز 11, خطای 3306 زمپ',
    h1: 'رفع ارور «MySQL shutdown unexpectedly» در زمپ',
    lead:
      'کنترل پنل زمپ برای دست‌کم پنج مشکل متفاوت همین یک پیام را نشان می‌دهد. راه حل به علت واقعی بستگی دارد و علت همیشه در یک فایل نوشته شده است. این راهنما نشان می‌دهد آن فایل را چطور بخوانید و هر حالت را بدون خراب کردن دیتابیس‌ها رفع کنید.',
    steps: [
      {
        h: '۱. قبل از هر کاری از پوشه data کپی بگیرید',
        p: 'MySQL را در زمپ Stop کنید و کل پوشه <code>C:\\xampp\\mysql\\data</code> را جای امنی کپی کنید. خیلی از «راه حل‌های» اینترنتی فایل‌های داخل همین پوشه را جایگزین می‌کنند. اگر یکی‌شان خراب کند، فقط همین کپی نجاتتان می‌دهد.'
      },
      {
        h: '۲. خطای واقعی را بخوانید',
        p: 'در کنترل پنل روی <b>Logs ← mysql_error.log</b> بزنید، یا فایل <code>C:\\xampp\\mysql\\data\\mysql_error.log</code> را باز کنید و به انتهای آن بروید. خط‌های <code>[ERROR]</code> درست قبل از <code>Aborting</code> نشان می‌دهند کدام بخش زیر مربوط به شماست.'
      },
      {
        h: '۳. خطای «Bind on TCP/IP port. Got error: 10013»',
        p: 'پورت 3306 دست کس دیگری است: یا یک سرویس MySQL دیگر، یا خود ویندوز. Hyper-V، WSL و Docker از طریق WinNAT بازه‌هایی از پورت‌ها را رزرو می‌کنند که اغلب 3306 هم داخلشان است. با <code>netsh interface ipv4 show excludedportrange protocol=tcp</code> بررسی کنید. اگر 3306 داخل یکی از بازه‌ها بود، این دستورها را در ترمینال <b>Administrator</b> اجرا کنید تا پورت برای همیشه مال شما شود:',
        code: winnat
      },
      {
        h: '۴. خطای «Can\'t open and lock privilege tables»',
        p: 'جدول سیستمی <code>mysql.db</code> (موتور Aria) به خاطر خاموشی ناگهانی یا قطع برق خراب شده است. خط <code>aria_recover_options=BACKUP,FORCE</code> را زیر <code>[mysqld]</code> در <code>my.ini</code> اضافه کنید تا MariaDB موقع استارت خودش جدول را تعمیر کند. بعد با <code>mysqlcheck -u root --all-databases --check</code> مطمئن شوید بقیه جدول‌ها سالم‌اند.'
      },
      {
        h: '۵. خطای «log sequence number … is in the future»',
        p: 'فایل‌های InnoDB با هم نمی‌خوانند. تقریبا همیشه علتش این است که <code>ibdata1</code>، <code>ib_logfile*</code> یا <code>aria_log*</code> از پوشه backup کپی شده‌اند. کپی کردن را ادامه ندهید. سرور را با <code>innodb_force_recovery</code> فقط‌خواندنی بالا بیاورید، با <code>mysqldump</code> از همه دیتابیس‌ها خروجی بگیرید و در یک پوشه data تازه import کنید.'
      },
      {
        h: '۶. سرور بالا می‌آید ولی با باز کردن یک جدول می‌میرد',
        p: 'یک جدول خراب است، معمولا جدول cache یا session که ردیف‌های حجیم داشته. اگر داده‌اش مهم نیست (مثل جدول <code>cache</code> در لاراول)، آن را drop کنید و از نو بسازید. برای داده واقعی، از دیتابیس بدون آن جدول dump بگیرید و جدول را از بکاپ برگردانید.'
      },
      {
        h: '۷. جلوگیری از تکرار',
        p: 'همیشه قبل از خاموش کردن ویندوز MySQL را از پنل Stop کنید. مقدارهای خیلی کوچک پیش‌فرض زمپ (<code>innodb_buffer_pool_size=16M</code> و <code>innodb_log_file_size=5M</code>) را بزرگ کنید و بکاپ منظم بگیرید، یا از ابزاری استفاده کنید که همه این کارها را خودکار انجام می‌دهد.'
      }
    ],
    faq: [
      {
        q: 'جایگزین کردن پوشه data با پوشه backup امن است؟',
        a: 'نه کاملا. کپی کردن ibdata1 یا فایل‌های aria_log از پوشه backup فایل‌هایی از دو زمان مختلف را قاطی می‌کند و باعث خطای log sequence number in the future می‌شود. روش امن‌تر گرفتن dump و import دوباره است.'
      },
      {
        q: 'چرا MySQL بعد از ری‌استارت درست می‌شود و دوباره خراب می‌شود؟',
        a: 'Hyper-V و WSL بازه‌های رزرو پورت را موقع بوت انتخاب می‌کنند. گاهی 3306 داخلشان می‌افتد و گاهی نه. رزرو 3306 با دستور netsh مشکل را برای همیشه حل می‌کند.'
      },
      {
        q: 'دیتابیس‌هایم از بین می‌روند؟',
        a: 'اگر اول از پوشه data کپی بگیرید و با dump و import برگردانید، نه. بیشتر وقت‌ها داده در تلاش‌های تعمیر از دست می‌رود، نه در خود کرش.'
      }
    ]
  },
  {
    slug: 'fa/mysql-port-3306-error-10013',
    lang: 'fa',
    pair: 'mysql-port-3306-error-10013',
    title: 'رفع خطای 10013 پورت 3306 در MySQL و زمپ | رزرو پورت در ویندوز',
    description:
      'چرا MySQL یا MariaDB در ویندوز ۱۰ و ۱۱ با خطای Got error: 10013 اجرا نمی‌شود در حالی که پورت 3306 آزاد است، و چطور پورت را با netsh برای همیشه رزرو کنیم.',
    keywords: 'خطای 10013 mysql, پورت 3306 زمپ, رزرو پورت ویندوز, winnat 3306, مشکل پورت mysql ویندوز 11',
    h1: 'خطای 10013 و بسته بودن پورت 3306 در ویندوز',
    lead:
      '<code>netstat</code> چیزی روی پورت 3306 نشان نمی‌دهد، ولی MySQL با خطای 10013 بالا نمی‌آید. پورت اشغال نیست، بلکه ویندوز آن را رزرو کرده است.',
    steps: [
      {
        h: 'علت',
        p: 'وقتی Hyper-V، WSL 2، Docker Desktop یا Windows Sandbox نصب باشد، سرویس WinNAT موقع بوت بازه‌هایی از پورت‌های TCP را رزرو می‌کند. هیچ برنامه‌ای نمی‌تواند روی پورت‌های این بازه‌ها گوش بدهد و این بازه‌ها بعد از هر ری‌استارت جابه‌جا می‌شوند. برای همین MySQL یک روز کار می‌کند و روز بعد نه.'
      },
      {
        h: 'بررسی',
        p: 'این دستور را اجرا کنید و دنبال بازه‌ای بگردید که 3306 داخلش باشد (مثلا <code>3257 3356</code>):',
        code: 'netsh interface ipv4 show excludedportrange protocol=tcp'
      },
      {
        h: 'راه حل دائمی',
        p: 'PowerShell یا CMD را <b>با Run as Administrator</b> باز کنید و این سه دستور را بزنید. بازه‌هایی که با <code>*</code> علامت خورده‌اند رزرو خود شما هستند، بعد از ری‌استارت هم می‌مانند و برنامه شما می‌تواند از آن‌ها استفاده کند.',
        code: winnat
      },
      {
        h: 'راه دیگر: عوض کردن پورت',
        p: 'اگر دسترسی ادمین ندارید، در فایل <code>my.ini</code> مقدار <code>port=</code> را هم در بخش <code>[client]</code> و هم در <code>[mysqld]</code> به یک پورت آزاد تغییر دهید و فایل <code>.env</code> پروژه را هم به‌روز کنید.'
      }
    ],
    faq: [
      { q: 'رزرو پورت WSL یا Docker را خراب می‌کند؟', a: 'نه. WinNAT برای بازه‌های خودش پورت‌های دیگری انتخاب می‌کند.' },
      { q: 'برای آپاچی روی پورت 80 هم لازم است؟', a: 'فقط اگر در لیست excludedportrange پورت 80 یا 443 دیده شود. همین دستور با startport=80 کار می‌کند.' }
    ]
  },
  {
    slug: 'fa/innodb-log-sequence-number-in-the-future',
    lang: 'fa',
    pair: 'innodb-log-sequence-number-in-the-future',
    title: 'رفع خطای log sequence number is in the future در زمپ و MariaDB',
    description:
      'بازیابی امن دیتابیس بعد از خطای InnoDB log sequence number is in the future: استارت فقط‌خواندنی با innodb_force_recovery، گرفتن dump و import در پوشه data تازه.',
    keywords: 'log sequence number is in the future, بازیابی دیتابیس زمپ, innodb_force_recovery زمپ, خرابی ibdata1, برگرداندن دیتابیس mysql',
    h1: 'خطای «log sequence number is in the future»: بازیابی امن',
    lead:
      'این خطا یعنی فایل‌های داده InnoDB و redo log مال دو زمان متفاوت‌اند. جدی است، ولی معمولا داده هنوز سر جایش است. قانون ساده است: داده را با dump بیرون بکشید و دیگر به فایل‌های موتور دست نزنید.',
    steps: [
      { h: '۱. اول کپی', p: 'MySQL را متوقف کنید و از کل پوشه data کپی بگیرید. هر قدم زیر را می‌توانید از روی همین کپی دوباره امتحان کنید.' },
      {
        h: '۲. استارت فقط‌خواندنی',
        p: 'سرور را یک بار با گزینه force recovery در خط فرمان استارت کنید (نه در my.ini). از عدد 1 شروع کنید و فقط اگر بالا نیامد بالاتر بروید.',
        code: 'mysqld --defaults-file=C:\\xampp\\mysql\\bin\\my.ini --standalone --innodb-force-recovery=1'
      },
      {
        h: '۳. dump گرفتن از همه دیتابیس‌ها',
        p: 'از هر دیتابیس یک فایل جدا بگیرید تا یک جدول خراب جلوی بقیه را نگیرد. اگر جدولی سرور را کرش داد، آن را با <code>--ignore-table=db.table</code> کنار بگذارید.',
        code: 'mysqldump -u root --routines --skip-lock-tables mydb > mydb.sql'
      },
      { h: '۴. ساخت پوشه data تازه', p: 'سرور را خاموش کنید و اسم پوشه data قدیمی را عوض کنید (پاکش نکنید). یک پوشه data تازه بسازید، سرور را عادی استارت کنید و dumpها را یکی‌یکی import کنید. بعد تعداد جدول‌ها را با نسخه قبلی مقایسه کنید.' },
      { h: '۵. تنظیمات پیش‌فرض را بزرگ کنید', p: 'زمپ با <code>innodb_buffer_pool_size=16M</code> و <code>innodb_log_file_size=5M</code> عرضه می‌شود و import‌های سنگین با این مقدارها کرش می‌کنند. روی هر کامپیوتر امروزی، 512M و 128M مقدارهای مناسبی هستند.' }
    ],
    faq: [
      { q: 'می‌توانم ib_logfile0 و ib_logfile1 را پاک کنم؟', a: 'فقط بعد از یک خاموشی تمیز و تایید‌شده. بعد از کرش، پاک کردن redo log تراکنش‌های ثبت‌شده را دور می‌ریزد. اول dump بگیرید.' }
    ]
  },
  {
    slug: 'fa/cant-open-and-lock-privilege-tables',
    lang: 'fa',
    pair: 'cant-open-and-lock-privilege-tables',
    title: "رفع خطای Can't open and lock privilege tables در MariaDB و زمپ",
    description:
      'MySQL زمپ یا MariaDB با خطای Index for table db is corrupt بالا نمی‌آید؟ چرا جدول‌های سیستمی Aria خراب می‌شوند و چطور امن تعمیرشان کنیم.',
    keywords: "can't open and lock privilege tables, خرابی جدول mysql.db, تعمیر جدول aria, ارور زمپ privilege tables",
    h1: 'خطای «Can’t open and lock privilege tables»: تعمیر mysql.db',
    lead:
      'سرور تا مرحله ready پیش می‌رود و بعد متوقف می‌شود، چون یکی از جدول‌های سیستمی دیتابیس <code>mysql</code> خراب است. دیتابیس‌های خودتان معمولا سالم‌اند و فقط جدول‌های کاربر و دسترسی باید تعمیر شوند.',
    steps: [
      { h: 'چرا جدول‌های Aria خراب می‌شوند', p: 'MariaDB جدول‌های دسترسی را با موتور Aria نگه می‌دارد. این موتور به فایل‌های <code>aria_log_control</code> و <code>aria_log.*</code> در پوشه data وابسته است. kill شدن سرور، قطع برق، یا کپی کردن این فایل‌ها از پوشه دیگر باعث می‌شود جدول‌ها crashed یا «from another system» دیده شوند.' },
      { h: 'تعمیر خودکار', p: 'این خط را زیر <code>[mysqld]</code> در <code>my.ini</code> اضافه کنید تا در استارت بعدی MariaDB به جای توقف، از جدول‌های خراب بکاپ بگیرد و تعمیرشان کند:', code: 'aria_recover_options=BACKUP,FORCE' },
      { h: 'تعمیر با SQL', p: 'وقتی سرور بالا آمد، جدول‌های سیستمی را تعمیر کنید و دسترسی‌ها را دوباره بارگذاری کنید:', code: 'REPAIR TABLE mysql.db, mysql.tables_priv, mysql.proxies_priv;\nFLUSH PRIVILEGES;' },
      { h: 'هیچ‌وقت aria_log را بین پوشه‌ها کپی نکنید', p: 'فایل control یک شمارنده transaction دارد. کپی کردن نسخه قدیمی‌ترش باعث می‌شود هر جدولی که بعد از آن تغییر کرده در استارت بعدی دوباره خراب دیده شود. چرخه بی‌پایان «تعمیر، ری‌استارت، دوباره خراب» از همین‌جا می‌آید.' }
    ],
    faq: [
      { q: 'کاربرها و رمزهایم از بین رفته‌اند؟', a: 'اگر REPAIR گزارش داد ردیف‌هایی از mysql.db حذف شده، چند دسترسی سطح دیتابیس از بین رفته است. آن‌ها را با GRANT دوباره بسازید. داده‌های برنامه‌تان آسیبی ندیده است.' }
    ]
  }
]
