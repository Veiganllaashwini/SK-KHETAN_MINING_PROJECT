// pm2 process file:  pm2 start ecosystem.config.js
module.exports = { apps: [{ name: 'skk-portal', script: 'server.js', node_args: '--no-warnings=ExperimentalWarning', cwd: __dirname, max_memory_restart: '400M' }] };
