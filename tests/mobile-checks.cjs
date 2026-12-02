const assert=require('node:assert/strict');
const fs=require('node:fs');
const QR=require('../lib/vendor/qr');
const manifest=JSON.parse(fs.readFileSync('public/manifest.webmanifest','utf8'));
assert.equal(manifest.display,'standalone');
assert.equal(manifest.scope,'/');
for(const icon of manifest.icons){const png=fs.readFileSync('public'+icon.src);const [w,h]=icon.sizes.split('x').map(Number);assert.equal(png.readUInt32BE(16),w);assert.equal(png.readUInt32BE(20),h);}
assert(fs.existsSync('app/download/page.tsx'));
const target='https://clover.example.com/download';const qr=new QR(-1,0);qr.addData(target);qr.make();const n=qr.getModuleCount();assert(n>20);let pbm=`P1\n${n+8} ${n+8}\n`;for(let y=-4;y<n+4;y++){for(let x=-4;x<n+4;x++)pbm+=(y>=0&&x>=0&&y<n&&x<n&&qr.isDark(y,x)?'1':'0')+' ';pbm+='\n';}if(process.argv[2])fs.writeFileSync(process.argv[2],pbm);
const sw=fs.readFileSync('public/sw.js','utf8');assert(sw.includes("request.method !== 'GET'"));assert(sw.includes("url.pathname.startsWith('/api/')"));assert(sw.includes("request.mode === 'navigate'"));console.log('PASS: manifest, icon dimensions, install route, QR matrix and offline cache policy checks.');
