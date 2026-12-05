import { spawn } from 'node:child_process';

const isWin = process.platform === 'win32';
const viteBin = isWin ? 'npx.cmd' : 'npx';

const serverProc = spawn('node', ['server/index.mjs'], { stdio: 'inherit' });
const viteProc = spawn(viteBin, ['vite'], { stdio: 'inherit', shell: isWin });

function shutdown() {
  serverProc.kill();
  viteProc.kill();
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

serverProc.on('exit', (code) => {
  if (code !== null && code !== 0) shutdown();
});
viteProc.on('exit', (code) => {
  if (code !== null && code !== 0) shutdown();
});
