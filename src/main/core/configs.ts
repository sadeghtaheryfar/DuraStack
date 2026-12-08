const MB = 1024 * 1024
const GB = 1024 * MB

export const slash = (p: string): string => p.replace(/\\/g, '/')

export function bufferPoolSize(totalMemBytes: number): number {
  const quarter = Math.floor(totalMemBytes / 4 / (128 * MB)) * 128 * MB
  return Math.min(4 * GB, Math.max(256 * MB, quarter))
}

export interface MyIniOptions {
  baseDir: string
  dataDir: string
  tmpDir: string
  errorLog: string
  pidFile: string
  port: number
  totalMemBytes: number
}

export function generateMyIni(o: MyIniOptions): string {
  const pool = Math.round(bufferPoolSize(o.totalMemBytes) / MB)
  return [
    '[client]',
    `port=${o.port}`,
    'default-character-set=utf8mb4',
    '',
    '[mysqld]',
    `port=${o.port}`,
    'bind-address=127.0.0.1',
    `basedir="${slash(o.baseDir)}"`,
    `datadir="${slash(o.dataDir)}"`,
    `tmpdir="${slash(o.tmpDir)}"`,
    `log_error="${slash(o.errorLog)}"`,
    `pid_file="${slash(o.pidFile)}"`,
    'character-set-server=utf8mb4',
    'collation-server=utf8mb4_unicode_ci',
    'max_allowed_packet=256M',
    'max_connections=200',
    `innodb_buffer_pool_size=${pool}M`,
    'innodb_log_file_size=256M',
    'innodb_log_buffer_size=32M',
    'innodb_flush_log_at_trx_commit=1',
    'innodb_doublewrite=1',
    'innodb_file_per_table=1',
    'aria_recover_options=BACKUP,FORCE',
    ''
  ].join('\r\n')
}

export interface HttpdOptions {
  serverRoot: string
  port: number
  documentRoot: string
  logsDir: string
  pidFile: string
  phpDir: string
  phpIniDir: string
  phpModule: string
}

export function generateHttpdConf(o: HttpdOptions): string {
  const modules = [
    'actions',
    'alias',
    'authz_core',
    'authz_host',
    'dir',
    'env',
    'headers',
    'log_config',
    'mime',
    'rewrite',
    'setenvif'
  ]
  const root = slash(o.serverRoot)
  const doc = slash(o.documentRoot)
  return [
    `Define SRVROOT "${root}"`,
    'ServerRoot "${SRVROOT}"',
    `Listen 127.0.0.1:${o.port}`,
    `ServerName localhost:${o.port}`,
    ...modules.map((m) => `LoadModule ${m}_module modules/mod_${m}.so`),
    `LoadModule php_module "${slash(o.phpDir)}/${o.phpModule}"`,
    `PHPIniDir "${slash(o.phpIniDir)}"`,
    'AddHandler application/x-httpd-php .php',
    'TypesConfig conf/mime.types',
    'DirectoryIndex index.php index.html',
    `DocumentRoot "${doc}"`,
    `<Directory "${doc}">`,
    '    Options Indexes FollowSymLinks',
    '    AllowOverride All',
    '    Require local',
    '</Directory>',
    '<Files ".ht*">',
    '    Require all denied',
    '</Files>',
    `PidFile "${slash(o.pidFile)}"`,
    `ErrorLog "${slash(o.logsDir)}/apache-error.log"`,
    'LogLevel warn',
    'LogFormat "%h %l %u %t \\"%r\\" %>s %b" common',
    `CustomLog "${slash(o.logsDir)}/apache-access.log" common`,
    'AcceptFilter http none',
    'AcceptFilter https none',
    'EnableSendfile off',
    ''
  ].join('\r\n')
}

export interface PhpIniOptions {
  phpDir: string
  tmpDir: string
  errorLog: string
  extensions: string[]
}

export const PHP_EXTENSIONS = [
  'curl',
  'fileinfo',
  'gd',
  'intl',
  'mbstring',
  'mysqli',
  'openssl',
  'pdo_mysql',
  'sodium',
  'zip'
]

export function generatePhpIni(o: PhpIniOptions): string {
  return [
    '[PHP]',
    'engine=On',
    'short_open_tag=Off',
    'memory_limit=512M',
    'max_execution_time=300',
    'max_input_time=300',
    'post_max_size=256M',
    'upload_max_filesize=256M',
    'display_errors=On',
    'display_startup_errors=On',
    'log_errors=On',
    'error_reporting=E_ALL',
    `error_log="${slash(o.errorLog)}"`,
    `extension_dir="${slash(o.phpDir)}/ext"`,
    `upload_tmp_dir="${slash(o.tmpDir)}"`,
    ...o.extensions.map((e) => `extension=${e}`),
    '',
    '[Date]',
    'date.timezone=UTC',
    '',
    '[Session]',
    `session.save_path="${slash(o.tmpDir)}"`,
    '',
    '[opcache]',
    'zend_extension=opcache',
    'opcache.enable=1',
    'opcache.validate_timestamps=1',
    'opcache.revalidate_freq=0',
    ''
  ].join('\r\n')
}
