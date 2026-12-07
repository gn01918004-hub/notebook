// 參照檢查：在 docs/ 資料夾內執行  node ../tools/check.js
const fs = require('fs');
eval(fs.readFileSync('data.js', 'utf8') + fs.readFileSync('laws.js', 'utf8') + fs.readFileSync('laws_history.js', 'utf8') + `
const ids = new Set(法規函釋.map(x => x.id)), bids = new Set(業務.map(x => x.id)), bad = [];
const art = r => { const [lid, n] = r.split(':'); const L = 法規全文.find(x => x.id === lid); return L && (!n || L.條.find(a => a.號 === n)); };
for (const b of 業務) {
  for (const l of b.法規 || []) if (!ids.has(l)) bad.push(b.id + ' 法規 ' + l);
  for (const r of b.相關業務 || []) if (!bids.has(r)) bad.push(b.id + ' 相關 ' + r);
  for (const r of b.條文 || []) if (!art(r)) bad.push(b.id + ' 條文 ' + r);
}
for (const t of 沿革) {
  for (const r of t.條文 || []) if (!art(r)) bad.push('沿革 ' + t.id + ' 條文 ' + r);
  for (const i of t.項目) if (!ids.has(i)) bad.push('沿革 ' + t.id + ' 項目 ' + i);
  for (const i of t.業務 || []) if (!bids.has(i)) bad.push('沿革 ' + t.id + ' 業務 ' + i);
}
for (const g of 歷史沿革) for (const x of g.項目) {
  if (x.全文 && !歷史法規全文.find(h => h.id === x.全文)) bad.push('歷史 全文 ' + x.全文);
  if (x.現行 && !art(x.現行)) bad.push('歷史 現行 ' + x.現行);
}
for (const l of 法規函釋) for (const r of l.條文 || []) if (!art(r)) bad.push(l.id + ' 條文 ' + r);
for (const l of 法規函釋) if (l.類型 !== '法規' && !l.層級) bad.push('缺層級 ' + l.id);
const file = (p, who) => { if (p && !fs.existsSync(p)) bad.push(who + ' 找不到檔案 ' + p); };
for (const b of 業務) for (const g of b.圖解 || []) { file(g.檔案, b.id); for (const f of g.圖) file(f.src, b.id); }
if (typeof 業務大類 !== 'undefined') {
  const seen = [], names = [];
  for (const g of 業務大類) { names.push(g.名稱); for (const it of g.項目) {
    const ids = typeof it === 'string' ? [it] : (names.push(it.子類), it.業務);
    for (const id of ids) { const b = 業務.find(x => x.id === id); if (!b) bad.push('業務大類 ' + g.名稱 + ' 找不到 ' + id); else if (b.分類 !== g.名稱) bad.push(id + ' 分類應為 ' + g.名稱); seen.push(id); } } }
  for (const b of 業務) if (b.分類 !== '共通事項' && seen.filter(x => x === b.id).length !== 1) bad.push('業務需在業務大類出現一次 ' + b.id);
  for (const k of ['辦理', '收費']) for (const id of 共通事項[k] || []) if ((業務.find(x => x.id === id) || {}).分類 !== '共通事項') bad.push('共通事項 ' + id);
  const flowLinks = (fl, who) => { for (const x of fl || []) for (const y of [x, ...(x.分支 || [])]) for (const id of [].concat(y.連結 || [])) if (!bids.has(id)) bad.push(who + ' 流程連結 ' + id); };
  for (const b of 業務) flowLinks(b.流程, b.id);
  const walk = (q, who) => { for (const o of q.選項) { if (o.到 && !bids.has(o.到)) bad.push('入口 ' + who + ' 到 ' + o.到); if (o.問題) walk(o.問題, who); else if (!o.到 && !o.結論) bad.push('入口 ' + who + ' 選項沒有去處 ' + o.答); } };
  for (const e of 入口) { if (!names.includes(e.分類)) bad.push('入口 不是大類或子類 ' + e.分類); walk(e.問題, e.分類); flowLinks(e.流程, '入口 ' + e.分類); }
  for (const n of names) if (!入口.some(e => e.分類 === n)) bad.push('大類／子類缺入口 ' + n);
}
if (typeof 操作手冊 !== 'undefined') {
  if (new Set(操作手冊.map(m => m.id)).size !== 操作手冊.length) bad.push('操作手冊 duplicate id');
  for (const m of 操作手冊) { file(m.檔案, m.id); for (const i of m.業務 || []) if (!bids.has(i)) bad.push('手冊 ' + m.id + ' 業務 ' + i);
    for (const c of m.章節) for (const f of c.圖 || []) file(f.src, m.id); }
}
const orphan = 法規函釋.filter(l => l.類型 !== '法規' && !沿革.some(t => t.項目.includes(l.id))).map(l => l.id);
if (ids.size !== 法規函釋.length || bids.size !== 業務.length || new Set(沿革.map(t => t.id)).size !== 沿革.length) bad.push('duplicate id');
console.log('業務', 業務.length, '函釋', 法規函釋.length, '沿革', 沿革.length, '歷史法規', 歷史法規全文.length);
console.log('未歸入沿革的函釋：', orphan.join('、') || '無');
console.log('problems', bad);`);
