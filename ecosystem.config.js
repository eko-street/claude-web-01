// ecosystem.config.js
// PM2 process configuration for Èkó Street
// Place this in the application root directory
//
// Usage:
//   pm2 start ecosystem.config.js
//   pm2 restart eko-street
//   pm2 logs eko-street
//   pm2 monit

module.exports = {
  apps: [
    {
      name: 'eko-street',
      script: 'node_modules/.bin/next',
      args: 'start',
      cwd: '/home/www/eko-street',

      // ── Instances & clustering ─────────────────────────────────────────────
      // 'max' uses all CPU cores — use 1 for a single-core VPS
      instances: 1,
      exec_mode: 'fork',

      // ── Restart behaviour ──────────────────────────────────────────────────
      autorestart: true,
      watch: false,           // Don't watch files in production
      max_memory_restart: '512M',
      restart_delay: 3000,
      max_restarts: 10,

      // ── Logging ────────────────────────────────────────────────────────────
      output: '/home/www/eko-street/logs/out.log',
      error:  '/home/www/eko-street/logs/error.log',
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
      merge_logs: true,

      // ── Environment ────────────────────────────────────────────────────────
      env: {
        NODE_ENV: 'production',
        PORT: 3000,
      },

      // ── Graceful shutdown ──────────────────────────────────────────────────
      kill_timeout: 5000,
      listen_timeout: 10000,

      // ── Source maps ────────────────────────────────────────────────────────
      source_map_support: true,
    },
  ],
}
