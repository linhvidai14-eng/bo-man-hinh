// Đóng gói bản portable Windows x64: dist/BoManHinh-win32-x64 + dist/BoManHinh-win-x64.zip
// Dùng: npm run pack   (tuỳ chọn: biến môi trường ELECTRON_ZIP_DIR = thư mục chứa electron-vX-win32-x64.zip có sẵn)
const path = require('path');
const fs = require('fs');
const { execFileSync } = require('child_process');
const root = path.join(__dirname, '..');
const out = path.join(root, 'dist');

(async () => {
  const { packager } = require('@electron/packager');
  const electronVersion = require(path.join(root, 'node_modules', 'electron', 'package.json')).version;
  const [dir] = await packager({
    dir: root,
    out,
    name: 'BoManHinh',
    executableName: 'BoManHinh',
    platform: 'win32',
    arch: 'x64',
    electronVersion,
    electronZipDir: process.env.ELECTRON_ZIP_DIR || undefined,
    icon: path.join(root, 'icon.ico'),
    asar: false,
    overwrite: true,
    prune: true,
    appCopyright: 'Non-commercial — xem LICENSE',
    win32metadata: { CompanyName: 'Bo Man Hinh', FileDescription: 'Bo Man Hinh', ProductName: 'Bo Man Hinh' },
    ignore: [/^\/(dist|data|TripoSR|tools\/pack\.js)(\/|$)/, /^\/\.git/, /\.log$/],
  });
  // dọn thư mục rỗng mà bước prune để lại
  (function rmEmpty(d) {
    for (const f of fs.readdirSync(d)) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) rmEmpty(p); }
    if (!fs.readdirSync(d).length) fs.rmdirSync(d);
  })(path.join(dir, 'resources', 'app', 'node_modules'));
  // giấy phép của Electron đi kèm bản đóng gói -> đổi tên để không bị ghi đè
  fs.renameSync(path.join(dir, 'LICENSE'), path.join(dir, 'LICENSE.electron.txt'));
  // tiện ích đặt cạnh exe: README, LICENSE, lối tắt, bộ cài TripoSR
  for (const f of ['README.md', 'LICENSE', 'install-shortcuts.ps1']) fs.copyFileSync(path.join(root, f), path.join(dir, f));
  fs.cpSync(path.join(root, 'tools', 'triposr'), path.join(dir, 'tools', 'triposr'), { recursive: true });
  const zip = path.join(out, 'BoManHinh-win-x64.zip');
  fs.rmSync(zip, { force: true });
  execFileSync('powershell', ['-NoProfile', '-Command',
    `Compress-Archive -Path '${dir}' -DestinationPath '${zip}' -CompressionLevel Optimal`], { stdio: 'inherit' });
  console.log('OK', dir, '\n', zip, (fs.statSync(zip).size / 1048576).toFixed(1) + ' MB');
})().catch(e => { console.error(e); process.exit(1); });
