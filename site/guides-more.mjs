const stopIis = `net stop W3SVC
sc config W3SVC start= disabled`

const resetRoot = `FLUSH PRIVILEGES;
ALTER USER 'root'@'localhost' IDENTIFIED BY '';
FLUSH PRIVILEGES;`

const repairAll = `cd C:\\xampp\\mysql\\bin
mysqlcheck -u root -p --all-databases --check --auto-repair`

export const MORE_GUIDES = [
  {
    slug: 'xampp-apache-port-80-in-use',
    lang: 'en',
    pair: 'fa/xampp-apache-port-80-in-use',
    title: 'Fix "Apache shutdown unexpectedly" and port 80 / 443 in use in XAMPP',
    description:
      'Why XAMPP Apache will not start because port 80 or 443 is in use (PID 4, IIS, Skype, VMware) and how to free the port or move Apache to 8080 on Windows 10 and 11.',
    keywords:
      'xampp apache shutdown unexpectedly, xampp port 80 in use, apache port 80 pid 4, xampp port 443 in use, change apache port 8080 xampp, apache not starting xampp',
    h1: 'Fix “Apache shutdown unexpectedly” and port 80 in use',
    lead:
      'The XAMPP panel says <code>Port 80 in use by "Unable to open process" with PID 4</code> and Apache stops a second after it starts. Another program already listens on port 80 or 443. Find it, then either stop it or move Apache to another port.',
    steps: [
      {
        h: 'Find what owns the port',
        p: 'Open CMD and list the processes listening on 80 and 443. The last column is the process ID. Look it up in Task Manager under <b>Details</b>.',
        code: 'netstat -ano | findstr ":80 :443"'
      },
      {
        h: 'PID 4 means a Windows service',
        p: 'PID 4 is the Windows kernel (<code>http.sys</code>). It is usually IIS (World Wide Web Publishing Service), Web Deployment Agent or SQL Server Reporting Services. Run this in an <b>administrator</b> terminal to stop IIS and keep it from starting again:',
        code: stopIis
      },
      {
        h: 'Other common owners',
        p: 'Skype (older versions) and VMware Workstation’s shared VMs service also take port 80 or 443. Turn off “Use port 80 and 443” in Skype’s advanced settings, or stop the <b>VMware Workstation Server</b> service.'
      },
      {
        h: 'Or move Apache to port 8080',
        p: 'In <code>C:\\xampp\\apache\\conf\\httpd.conf</code> change <code>Listen 80</code> to <code>Listen 8080</code> and <code>ServerName localhost:80</code> to <code>ServerName localhost:8080</code>. For HTTPS, change <code>443</code> to <code>4433</code> in <code>conf\\extra\\httpd-ssl.conf</code>. Open your sites at <code>http://localhost:8080</code>.'
      },
      {
        h: 'Still failing on a free port?',
        p: 'Open <b>Logs → Apache (error.log)</b>. A missing <code>VCRUNTIME140.dll</code> means the Visual C++ Redistributable is not installed. A syntax error in <code>httpd.conf</code> is shown with the exact line number; run <code>httpd -t</code> from <code>C:\\xampp\\apache\\bin</code> to test the config.'
      }
    ],
    faq: [
      {
        q: 'Is it safe to disable the World Wide Web Publishing Service?',
        a: 'Yes, if you do not host sites with IIS. You can turn it back on with sc config W3SVC start= auto.'
      },
      {
        q: 'Why does port 80 show as reserved?',
        a: 'If netsh interface ipv4 show excludedportrange protocol=tcp lists a range containing 80, Hyper-V or WSL reserved it. Reserve the port yourself with netsh as an administrator, the same way as for MySQL port 3306.'
      }
    ]
  },
  {
    slug: 'phpmyadmin-1045-access-denied-root',
    lang: 'en',
    pair: 'fa/phpmyadmin-1045-access-denied-root',
    title: 'phpMyAdmin #1045 Access denied for user root@localhost: fix in XAMPP',
    description:
      'Fix "#1045 - Access denied for user \'root\'@\'localhost\' (using password: NO/YES)" in phpMyAdmin and XAMPP: match config.inc.php to the real password, or reset the root password safely with skip-grant-tables.',
    keywords:
      'phpmyadmin 1045 access denied, access denied for user root localhost xampp, reset mysql root password xampp, phpmyadmin config.inc.php password, mariadb reset root password',
    h1: 'phpMyAdmin #1045: Access denied for user root@localhost',
    lead:
      'MySQL is running, but phpMyAdmin answers <code>#1045 - Access denied for user \'root\'@\'localhost\'</code>. The password phpMyAdmin sends does not match the one stored in MySQL. Either tell phpMyAdmin the right password or reset it.',
    steps: [
      {
        h: 'Read the end of the message',
        p: '<code>(using password: NO)</code> means phpMyAdmin sent an empty password, but root has one. <code>(using password: YES)</code> means it sent a password and it was wrong.'
      },
      {
        h: 'Set the password phpMyAdmin uses',
        p: 'Open <code>C:\\xampp\\phpMyAdmin\\config.inc.php</code>. Set <code>$cfg[\'Servers\'][$i][\'password\']</code> to the real root password, or set <code>$cfg[\'Servers\'][$i][\'auth_type\']</code> to <code>\'cookie\'</code> so phpMyAdmin shows a login form instead.'
      },
      {
        h: 'Forgot the password? Start without grant checks',
        p: 'Stop MySQL. In <code>C:\\xampp\\mysql\\bin\\my.ini</code> add <code>skip-grant-tables</code> on a new line under <code>[mysqld]</code>, then start MySQL. While this line is there, anyone on the machine can log in without a password, so keep it only for the next step.'
      },
      {
        h: 'Reset the root password',
        p: 'Open <b>Shell</b> in the XAMPP panel, run <code>mysql -u root</code> and execute the statements below. Put your new password between the quotes, or leave them empty for the XAMPP default.',
        code: resetRoot
      },
      {
        h: 'Turn grant checks back on',
        p: 'Stop MySQL, remove <code>skip-grant-tables</code> from <code>my.ini</code>, start MySQL again and update <code>config.inc.php</code> to match the new password.'
      }
    ],
    faq: [
      {
        q: 'ALTER USER fails with "The MariaDB server is running with the --skip-grant-tables option"',
        a: 'Run FLUSH PRIVILEGES first. It loads the grant tables again, and ALTER USER works after it.'
      },
      {
        q: 'The error says Can\'t open and lock privilege tables instead',
        a: 'That is a different problem: the mysql.db or mysql.user table is damaged. See the guide on repairing privilege tables.'
      }
    ]
  },
  {
    slug: 'table-is-marked-as-crashed-and-should-be-repaired',
    lang: 'en',
    pair: 'fa/table-is-marked-as-crashed-and-should-be-repaired',
    title: 'Fix "Table is marked as crashed and should be repaired" in MySQL / MariaDB',
    description:
      'How to repair a MyISAM or Aria table that MySQL or MariaDB reports as "marked as crashed and should be repaired": REPAIR TABLE, mysqlcheck --auto-repair, offline myisamchk and aria_chk, and how to prevent it.',
    keywords:
      'table is marked as crashed and should be repaired, repair table mysql, mysqlcheck auto-repair, myisamchk repair, aria_chk repair, xampp table crashed',
    h1: '“Table is marked as crashed and should be repaired”',
    lead:
      'A MyISAM or Aria table was being written when MySQL was killed or the power went out, so the server flagged it. The data is usually still there. Repair the table instead of deleting it.',
    steps: [
      {
        h: 'Back up first',
        p: 'Stop MySQL and copy the database folder from <code>C:\\xampp\\mysql\\data</code>. A repair can drop rows it cannot read, and the copy lets you try again.'
      },
      {
        h: 'Repair one table',
        p: 'Start MySQL, open phpMyAdmin or the MySQL shell and run <code>CHECK TABLE your_table;</code> then <code>REPAIR TABLE your_table;</code>. In phpMyAdmin you can also tick the table and choose <b>Repair table</b>.'
      },
      {
        h: 'Repair every table at once',
        p: 'From a terminal, let <code>mysqlcheck</code> check all databases and repair what it finds:',
        code: repairAll
      },
      {
        h: 'If MySQL will not start at all',
        p: 'Repair the files offline while the server is stopped. Use <code>myisamchk -r</code> for <code>.MYI</code> files and <code>aria_chk -r</code> for <code>.MAI</code> files, for example <code>aria_chk -r C:\\xampp\\mysql\\data\\mysql\\db.MAI</code>.'
      },
      {
        h: 'Prevent it',
        p: 'Convert application tables to InnoDB, which recovers from crashes automatically: <code>ALTER TABLE your_table ENGINE=InnoDB;</code>. For the system tables, add <code>aria_recover_options=BACKUP,FORCE</code> under <code>[mysqld]</code> so Aria repairs them on start.'
      }
    ],
    faq: [
      {
        q: 'Does this happen to InnoDB tables?',
        a: 'No. InnoDB uses a redo log and recovers on start. This message is specific to MyISAM and Aria tables.'
      },
      {
        q: 'REPAIR TABLE says "The storage engine for the table doesn\'t support repair"',
        a: 'The table is InnoDB. Dump it with mysqldump and import it again, or use innodb_force_recovery only to get a dump.'
      }
    ]
  },
  {
    slug: 'fa/xampp-apache-port-80-in-use',
    lang: 'fa',
    pair: 'xampp-apache-port-80-in-use',
    title: 'رفع ارور Apache shutdown unexpectedly و اشغال بودن پورت 80 در زمپ',
    description:
      'چرا آپاچی زمپ به خاطر اشغال بودن پورت 80 یا 443 اجرا نمی‌شود (PID 4، IIS، اسکایپ، VMware) و چطور پورت را آزاد کنیم یا آپاچی را به 8080 ببریم.',
    keywords: 'رفع ارور آپاچی زمپ, پورت 80 زمپ, apache shutdown unexpectedly زمپ, اجرا نشدن apache در xampp, تغییر پورت آپاچی زمپ',
    h1: 'رفع «Apache shutdown unexpectedly» و اشغال بودن پورت 80',
    lead:
      'کنترل پنل زمپ پیام <code>Port 80 in use by "Unable to open process" with PID 4</code> را نشان می‌دهد و آپاچی یک ثانیه بعد از استارت می‌ایستد. برنامه دیگری روی پورت 80 یا 443 نشسته است. پیدایش کنید و یا متوقفش کنید یا پورت آپاچی را عوض کنید.',
    steps: [
      {
        h: 'پیدا کردن برنامه‌ای که پورت را گرفته',
        p: 'CMD را باز کنید و برنامه‌های روی پورت 80 و 443 را ببینید. ستون آخر شناسه پروسه است. آن را در Task Manager در تب <b>Details</b> پیدا کنید.',
        code: 'netstat -ano | findstr ":80 :443"'
      },
      {
        h: 'PID 4 یعنی یک سرویس ویندوز',
        p: 'PID 4 خود ویندوز است (<code>http.sys</code>). معمولا IIS (سرویس World Wide Web Publishing)، Web Deployment Agent یا SQL Server Reporting Services است. در ترمینال <b>Administrator</b> این دستورها IIS را متوقف و غیرفعال می‌کنند:',
        code: stopIis
      },
      {
        h: 'مقصرهای رایج دیگر',
        p: 'اسکایپ (نسخه‌های قدیمی) و سرویس اشتراک ماشین مجازی VMware Workstation هم پورت 80 یا 443 را می‌گیرند. در تنظیمات پیشرفته اسکایپ گزینه استفاده از پورت 80 و 443 را خاموش کنید یا سرویس <b>VMware Workstation Server</b> را متوقف کنید.'
      },
      {
        h: 'یا آپاچی را به پورت 8080 ببرید',
        p: 'در فایل <code>C:\\xampp\\apache\\conf\\httpd.conf</code> خط <code>Listen 80</code> را به <code>Listen 8080</code> و <code>ServerName localhost:80</code> را به <code>ServerName localhost:8080</code> تغییر دهید. برای HTTPS در <code>conf\\extra\\httpd-ssl.conf</code> عدد <code>443</code> را به <code>4433</code> تغییر دهید. سایت‌ها را با <code>http://localhost:8080</code> باز کنید.'
      },
      {
        h: 'با پورت آزاد هم اجرا نمی‌شود؟',
        p: 'از <b>Logs ← Apache (error.log)</b> لاگ را ببینید. نبودن <code>VCRUNTIME140.dll</code> یعنی Visual C++ Redistributable نصب نیست. خطای نوشتاری در <code>httpd.conf</code> با شماره خط نمایش داده می‌شود؛ با اجرای <code>httpd -t</code> در پوشه <code>C:\\xampp\\apache\\bin</code> کانفیگ را تست کنید.'
      }
    ],
    faq: [
      {
        q: 'غیرفعال کردن سرویس World Wide Web Publishing مشکلی ندارد؟',
        a: 'اگر با IIS سایت میزبانی نمی‌کنید نه. با دستور sc config W3SVC start= auto دوباره فعال می‌شود.'
      },
      {
        q: 'چرا پورت 80 رزرو شده نشان داده می‌شود؟',
        a: 'اگر دستور netsh interface ipv4 show excludedportrange protocol=tcp بازه‌ای شامل 80 نشان دهد، Hyper-V یا WSL آن را رزرو کرده‌اند. مثل پورت 3306 مای‌اس‌کیوال، با netsh و دسترسی ادمین پورت را برای خودتان رزرو کنید.'
      }
    ]
  },
  {
    slug: 'fa/phpmyadmin-1045-access-denied-root',
    lang: 'fa',
    pair: 'phpmyadmin-1045-access-denied-root',
    title: 'رفع ارور 1045 Access denied for user root در phpMyAdmin زمپ',
    description:
      'رفع خطای «#1045 - Access denied for user \'root\'@\'localhost\'» در phpMyAdmin و زمپ: تنظیم رمز در config.inc.php یا ریست امن رمز root با skip-grant-tables.',
    keywords: 'ارور 1045 phpmyadmin, access denied for user root زمپ, ریست رمز root mysql زمپ, فراموشی رمز phpmyadmin, config.inc.php رمز',
    h1: 'ارور ۱۰۴۵ در phpMyAdmin: Access denied for user root',
    lead:
      'MySQL روشن است اما phpMyAdmin پیام <code>#1045 - Access denied for user \'root\'@\'localhost\'</code> می‌دهد. رمزی که phpMyAdmin می‌فرستد با رمز ذخیره‌شده در MySQL یکی نیست. یا رمز درست را به phpMyAdmin بدهید یا رمز را ریست کنید.',
    steps: [
      {
        h: 'انتهای پیام را بخوانید',
        p: '<code>(using password: NO)</code> یعنی phpMyAdmin رمز خالی فرستاده ولی root رمز دارد. <code>(using password: YES)</code> یعنی رمز فرستاده و اشتباه بوده است.'
      },
      {
        h: 'رمز phpMyAdmin را تنظیم کنید',
        p: 'فایل <code>C:\\xampp\\phpMyAdmin\\config.inc.php</code> را باز کنید. مقدار <code>$cfg[\'Servers\'][$i][\'password\']</code> را رمز واقعی root بگذارید، یا <code>$cfg[\'Servers\'][$i][\'auth_type\']</code> را <code>\'cookie\'</code> کنید تا phpMyAdmin فرم ورود نشان دهد.'
      },
      {
        h: 'رمز را فراموش کرده‌اید؟ بدون بررسی دسترسی اجرا کنید',
        p: 'MySQL را متوقف کنید. در <code>C:\\xampp\\mysql\\bin\\my.ini</code> زیر <code>[mysqld]</code> یک خط <code>skip-grant-tables</code> اضافه کنید و MySQL را استارت کنید. تا وقتی این خط هست هر کسی روی سیستم بدون رمز وارد می‌شود، پس فقط برای قدم بعد نگهش دارید.'
      },
      {
        h: 'رمز root را ریست کنید',
        p: 'از کنترل پنل زمپ <b>Shell</b> را باز کنید، <code>mysql -u root</code> را اجرا کنید و دستورهای زیر را بزنید. رمز جدید را بین علامت‌ها بنویسید یا برای حالت پیش‌فرض زمپ خالی بگذارید.',
        code: resetRoot
      },
      {
        h: 'بررسی دسترسی را دوباره روشن کنید',
        p: 'MySQL را متوقف کنید، <code>skip-grant-tables</code> را از <code>my.ini</code> پاک کنید، دوباره استارت کنید و رمز جدید را در <code>config.inc.php</code> هم بنویسید.'
      }
    ],
    faq: [
      {
        q: 'ALTER USER خطای «running with the --skip-grant-tables option» می‌دهد',
        a: 'اول FLUSH PRIVILEGES را اجرا کنید. جدول‌های دسترسی دوباره بارگذاری می‌شوند و بعد از آن ALTER USER کار می‌کند.'
      },
      {
        q: 'به جای این ارور، Can\'t open and lock privilege tables می‌بینم',
        a: 'آن مشکل دیگری است: جدول mysql.db یا mysql.user خراب شده است. راهنمای تعمیر جدول‌های دسترسی را ببینید.'
      }
    ]
  },
  {
    slug: 'fa/table-is-marked-as-crashed-and-should-be-repaired',
    lang: 'fa',
    pair: 'table-is-marked-as-crashed-and-should-be-repaired',
    title: 'رفع ارور Table is marked as crashed and should be repaired در MySQL',
    description:
      'تعمیر جدول MyISAM یا Aria که MySQL یا MariaDB آن را «marked as crashed» اعلام کرده: REPAIR TABLE، mysqlcheck با auto-repair، تعمیر آفلاین با myisamchk و aria_chk و راه جلوگیری.',
    keywords: 'table is marked as crashed and should be repaired, تعمیر جدول mysql, رفع خرابی جدول زمپ, repair table phpmyadmin, mysqlcheck auto-repair',
    h1: 'رفع ارور «Table is marked as crashed and should be repaired»',
    lead:
      'وقتی MySQL وسط نوشتن روی یک جدول MyISAM یا Aria بسته شده یا برق رفته، سرور آن جدول را خراب علامت زده است. معمولا داده‌ها هنوز سالم‌اند. به جای پاک کردن، جدول را تعمیر کنید.',
    steps: [
      {
        h: 'اول بکاپ بگیرید',
        p: 'MySQL را متوقف کنید و پوشه دیتابیس را از <code>C:\\xampp\\mysql\\data</code> کپی کنید. تعمیر ممکن است ردیف‌های غیرقابل‌خواندن را حذف کند و این کپی اجازه تلاش دوباره می‌دهد.'
      },
      {
        h: 'تعمیر یک جدول',
        p: 'MySQL را استارت کنید، در phpMyAdmin یا شل MySQL دستور <code>CHECK TABLE your_table;</code> و بعد <code>REPAIR TABLE your_table;</code> را اجرا کنید. در phpMyAdmin هم می‌توانید جدول را تیک بزنید و <b>Repair table</b> را انتخاب کنید.'
      },
      {
        h: 'تعمیر همه جدول‌ها با هم',
        p: 'در ترمینال بگذارید <code>mysqlcheck</code> همه دیتابیس‌ها را بررسی و موارد خراب را تعمیر کند:',
        code: repairAll
      },
      {
        h: 'اگر MySQL اصلا بالا نمی‌آید',
        p: 'با سرور خاموش، فایل‌ها را آفلاین تعمیر کنید. برای فایل‌های <code>.MYI</code> از <code>myisamchk -r</code> و برای <code>.MAI</code> از <code>aria_chk -r</code> استفاده کنید، مثلا <code>aria_chk -r C:\\xampp\\mysql\\data\\mysql\\db.MAI</code>.'
      },
      {
        h: 'جلوگیری',
        p: 'جدول‌های برنامه را به InnoDB تبدیل کنید که خودش بعد از خرابی بازیابی می‌شود: <code>ALTER TABLE your_table ENGINE=InnoDB;</code>. برای جدول‌های سیستمی، <code>aria_recover_options=BACKUP,FORCE</code> را زیر <code>[mysqld]</code> اضافه کنید تا Aria موقع استارت تعمیرشان کند.'
      }
    ],
    faq: [
      {
        q: 'این مشکل برای جدول‌های InnoDB هم پیش می‌آید؟',
        a: 'نه. InnoDB با redo log موقع استارت بازیابی می‌شود. این پیام مخصوص جدول‌های MyISAM و Aria است.'
      },
      {
        q: 'REPAIR TABLE می‌گوید storage engine از repair پشتیبانی نمی‌کند',
        a: 'جدول InnoDB است. با mysqldump خروجی بگیرید و دوباره ایمپورت کنید، یا innodb_force_recovery را فقط برای گرفتن خروجی استفاده کنید.'
      }
    ]
  }
]
