#!/usr/bin/env node
// Genera images/icon.png y images/previews/<tema>.png a partir de los JSON de themes/.
// Las vistas previas se dibujan con los colores reales de cada tema y se capturan con
// Edge o Chrome en modo headless.
//
// Uso:  node scripts/render-images.js
// Navegador: se detecta solo; para otro, define BROWSER_PATH con la ruta al ejecutable.

const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
const OUT = path.join(ROOT, 'images');
const PREVIEWS = path.join(OUT, 'previews');

// ---------- JSONC ----------
function stripJsonc(s) {
  let o = '', i = 0, inS = false;
  while (i < s.length) {
    const c = s[i], n = s[i + 1];
    if (inS) {
      o += c;
      if (c === '\\') { o += n; i += 2; continue; }
      if (c === '"') inS = false;
      i++; continue;
    }
    if (c === '"') { inS = true; o += c; i++; continue; }
    if (c === '/' && n === '/') { while (i < s.length && s[i] !== '\n') i++; continue; }
    if (c === '/' && n === '*') { i += 2; while (i < s.length && !(s[i] === '*' && s[i + 1] === '/')) i++; i += 2; continue; }
    o += c; i++;
  }
  return JSON.parse(o.replace(/,(\s*[}\]])/g, '$1'));
}

// ---------- Resolución de colores de tokens (TextMate + semántico) ----------
const asList = s => (Array.isArray(s) ? s : String(s).split(',')).map(x => x.trim()).filter(Boolean);
const matches = (sel, scope) => scope === sel || scope.startsWith(sel + '.');

function makeResolver(theme) {
  const rules = theme.tokenColors.map((r, i) => ({ sels: asList(r.scope || ''), s: r.settings, i }));
  const sem = theme.semanticTokenColors || {};
  const fg = theme.colors['editor.foreground'];
  return (scopes, semType) => {
    let style = {};
    // Las reglas que coinciden con el scope más interno ganan; luego el selector más largo; luego la regla posterior.
    for (const scope of scopes) {
      let best = null;
      for (const r of rules) for (const sel of r.sels) {
        if (!matches(sel, scope)) continue;
        const score = sel.split('.').length * 1000 + r.i;
        if (!best || score > best.score) best = { score, s: r.s };
      }
      if (best) { style = { ...best.s }; break; }
    }
    if (semType && theme.semanticHighlighting !== false) {
      const [type] = semType.split('.');
      const v = sem[semType] ?? sem[type];
      if (v) style = { ...style, ...(typeof v === 'string' ? { foreground: v } : v) };
    }
    const fontStyle = style.fontStyle || '';
    return { color: style.foreground || fg, italic: /italic/.test(fontStyle), bold: /bold/.test(fontStyle) };
  };
}

// ---------- Código de ejemplo ----------
// Cada línea es una lista de segmentos "rol:texto" separados por "|". Sin rol = texto plano.
const ROLES = {
  c: [['comment.line.double-slash']],
  k: [['keyword.control']],
  s: [['storage.type']],
  m: [['storage.modifier']],
  str: 'string',
  n: [['constant.numeric']],
  b: [['constant.language']],
  f: [['entity.name.function'], 'method'],
  cls: [['entity.name.type.class'], 'class'],
  t: [['support.type.primitive']],
  vc: [['variable.other.constant'], 'variable.readonly'],
  p: [['variable.parameter'], 'parameter'],
  pr: [['variable.other.property'], 'property'],
  key: [['meta.object-literal.key'], 'property'],
  o: [['keyword.operator']],
  pu: [['punctuation.separator']],
  dp: [['punctuation.decorator', 'meta.decorator']],
  dec: [['entity.name.function.decorator', 'meta.decorator'], 'function'],
  th: [['variable.language.this']],
  re: [['string.regexp']],
  br: 'bracket',
};

const sample = name => [
  `c:// Tanke Themes · ${name}`,
  `k:import| |br:{| |cls:Injectable| |br:}| |k:from| |str:'@angular/core'|pu:;`,
  `k:import| |br:{| |cls:HttpClient| |br:}| |k:from| |str:'@angular/common/http'|pu:;`,
  ``,
  `dp:@|dec:Injectable|br:(|br:{| |key:providedIn|pu::| |str:'root'| |br:}|br:)`,
  `k:export| |s:class| |cls:ThemeService| |br:{`,
  `  |m:private| |m:readonly| |pr:themes|pu::| |t:string|br:[|br:]| |o:=| |br:[|str:'abyss'|pu:,| |str:'velvet'|br:]|pu:;`,
  `  |m:private| |pr:active| |o:=| |n:0|pu:;`,
  ``,
  `  |s:constructor|br:(|m:private| |p:http|pu::| |cls:HttpClient|br:)| |br:{|br:}`,
  ``,
  `  |m:async| |f:load|br:(|p:name|pu::| |t:string|br:)|pu::| |cls:Promise|o:<|t:boolean|o:>| |br:{`,
  `    |s:const| |vc:index| |o:=| |th:this|pu:.|pr:themes|pu:.|f:indexOf|br:(|p:name|br:)|pu:;`,
  `    |k:if| |br:(|vc:index| |o:===| |o:-|n:1|br:)| |k:return| |b:false|pu:;`,
  `    |th:this|pu:.|pr:active| |o:=| |vc:index| |o:*| |n:2| |o:+| |n:1|pu:;`,
  `    |k:return| |re:/^[a-z]+$/|pu:.|f:test|br:(|p:name|br:)|pu:;`,
  `  |br:}`,
  `|br:}`,
];
const CURSOR_LINE = 13; // 1-based

const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function renderCode(theme, name) {
  const c = theme.colors;
  const resolve = makeResolver(theme);
  const bracketColors = [1, 2, 3, 4, 5, 6].map(i => c[`editorBracketHighlight.foreground${i}`]).filter(Boolean);
  const guide = c['editorIndentGuide.background'] || '#404040';
  const guideActive = c['editorIndentGuide.activeBackground'] || guide;
  let depth = 0;
  const span = (text, { color, italic, bold }) =>
    `<span style="color:${color}${italic ? ';font-style:italic' : ''}${bold ? ';font-weight:bold' : ''}">${esc(text)}</span>`;

  return sample(name).map((line, idx) => {
    const n = idx + 1;
    let html = '';
    let segs = line ? line.split('|') : [];
    // Guías de indentación: cada 2 espacios iniciales.
    if (segs.length && /^ +$/.test(segs[0])) {
      const levels = segs.shift().length / 2;
      for (let l = 0; l < levels; l++) {
        const active = l === 1 && n >= 13 && n <= 16;
        html += `<span class="ig" style="border-left-color:${active ? guideActive : guide}">  </span>`;
      }
    }
    for (const seg of segs) {
      const m = /^([a-z]+):(.*)$/s.exec(seg);
      const role = m && ROLES[m[1]] ? m[1] : null;
      const text = role ? m[2] : seg;
      if (!role) { html += span(text, resolve(['source'])); continue; }
      const def = ROLES[role];
      if (def === 'bracket') {
        const open = '([{'.includes(text);
        if (!open) depth--;
        const col = bracketColors.length ? bracketColors[((depth % bracketColors.length) + bracketColors.length) % bracketColors.length] : c['editor.foreground'];
        if (open) depth++;
        html += span(text, { color: col });
      } else if (def === 'string') {
        const q = text[0], body = text.slice(1, -1);
        const qs = resolve(['punctuation.definition.string.begin', 'string.quoted.single']);
        html += span(q, qs) + span(body, resolve(['string.quoted.single'])) + span(q, qs);
      } else {
        html += span(text, resolve(def[0], def[1]));
      }
    }
    // Selección sobre la segunda aparición de "themes" en la línea del cursor.
    if (n === CURSOR_LINE) {
      html = html.replace(/>themes</, ` class="sel">themes<`).replace(/(indexOf<\/span>)/, '$1<span class="cursor"></span>');
    }
    if (n === 7) html = html.replace(/>themes</, ` class="selhl">themes<`);
    return { n, html };
  });
}

// ---------- Íconos de la barra de actividad ----------
const ICONS = {
  files: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/>',
  search: '<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/>',
  git: '<circle cx="6" cy="6" r="2.2"/><circle cx="6" cy="18" r="2.2"/><circle cx="18" cy="8" r="2.2"/><path d="M6 8.2v7.6M18 10.2c0 4-6 3-11 6"/>',
  ext: '<rect x="4" y="4" width="7" height="7" rx="1"/><rect x="13" y="13" width="7" height="7" rx="1"/><rect x="4" y="13" width="7" height="7" rx="1"/><rect x="14" y="3" width="6" height="6" rx="1" transform="rotate(12 17 6)"/>',
};
const icon = (d, color) => `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="${color}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;

function previewHtml(theme, label) {
  const c = theme.colors;
  const g = (k, fb) => c[k] || fb;
  const fg = g('foreground', c['editor.foreground']);
  const code = renderCode(theme, theme.name);
  const ansi = k => g('terminal.ansi' + k, fg);
  const git = k => g(`gitDecoration.${k}ResourceForeground`, fg);
  const tree = [
    { d: 0, t: 'src', folder: true },
    { d: 1, t: 'app.component.html', col: git('modified'), badge: 'M' },
    { d: 1, t: 'theme.service.ts', col: git('modified'), badge: 'M', active: true },
    { d: 1, t: 'tokens.ts', col: git('untracked'), badge: 'U' },
    { d: 1, t: 'styles.scss' },
    { d: 0, t: 'node_modules', folder: true, col: git('ignored') },
    { d: 0, t: 'package.json' },
    { d: 0, t: 'README.md' },
  ];
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{width:1100px;height:640px;overflow:hidden;font:13px "Segoe UI",system-ui,sans-serif;color:${fg};background:${c['editor.background']}}
  .win{display:grid;grid-template-rows:30px 1fr 22px;height:100%}
  .title{background:${g('titleBar.activeBackground', c['editor.background'])};color:${g('titleBar.activeForeground', fg)};display:flex;align-items:center;justify-content:center;position:relative;font-size:12px}
  .dots{position:absolute;left:12px;display:flex;gap:7px}.dots i{width:11px;height:11px;border-radius:50%;display:block;opacity:.85}
  .tag{position:absolute;right:12px;font-size:11px;padding:2px 9px;border-radius:9px;background:${g('badge.background', '#888')};color:${g('badge.foreground', '#fff')};font-weight:600}
  .main{display:grid;grid-template-columns:48px 230px 1fr;min-height:0}
  .act{background:${g('activityBar.background', '#333')};display:flex;flex-direction:column;align-items:center;padding-top:6px;gap:4px}
  .act div{width:48px;height:46px;display:flex;align-items:center;justify-content:center;position:relative;border-left:2px solid transparent}
  .act .on{border-left-color:${g('activityBar.activeBorder', g('activityBar.foreground', fg))}}
  .act .bd{position:absolute;right:7px;bottom:7px;min-width:16px;height:16px;border-radius:8px;font-size:9px;font-weight:700;display:flex;align-items:center;justify-content:center;background:${g('activityBarBadge.background', '#007acc')};color:${g('activityBarBadge.foreground', '#fff')}}
  .side{background:${g('sideBar.background', '#252526')};color:${g('sideBar.foreground', fg)};display:flex;flex-direction:column;border-right:1px solid ${g('sideBar.border', 'transparent')}}
  .side h4{font-size:11px;font-weight:400;letter-spacing:.04em;padding:9px 20px;color:${g('sideBarTitle.foreground', fg)}}
  .sec{font-size:11px;font-weight:700;padding:3px 12px;background:${g('sideBarSectionHeader.background', 'transparent')};color:${g('sideBarSectionHeader.foreground', fg)};border-top:1px solid ${g('sideBarSectionHeader.border', 'transparent')}}
  .it{height:22px;display:flex;align-items:center;padding-right:12px;white-space:nowrap}
  .it .nm{flex:1}.it .b{font-size:11px;font-weight:600}
  .it.act2{background:${g('list.activeSelectionBackground', '#094771')};color:${g('list.activeSelectionForeground', '#fff')}}
  .it.hov{background:${g('list.hoverBackground', '#2a2d2e')}}
  .ed{display:grid;grid-template-rows:35px 22px 1fr 150px;min-width:0;min-height:0;background:${c['editor.background']}}
  .tabs{display:flex;background:${g('editorGroupHeader.tabsBackground', '#252526')}}
  .tab{padding:0 16px;display:flex;align-items:center;gap:8px;border-right:1px solid ${g('tab.border', 'transparent')};background:${g('tab.inactiveBackground', '#2d2d2d')};color:${g('tab.inactiveForeground', fg)};border-top:2px solid transparent}
  .tab.on{background:${g('tab.activeBackground', c['editor.background'])};color:${g('tab.activeForeground', '#fff')};border-top-color:${g('tab.activeBorderTop', 'transparent')}}
  .crumb{display:flex;align-items:center;gap:6px;padding:0 16px;font-size:12px;background:${g('breadcrumb.background', c['editor.background'])};color:${g('breadcrumb.foreground', fg)}}
  .crumb b{font-weight:400;color:${g('breadcrumb.activeSelectionForeground', fg)}}
  .code{font:13.5px/19px "Cascadia Mono",Consolas,monospace;padding-top:4px;overflow:hidden;white-space:pre}
  .ln{display:flex;height:19px}
  .ln.cur{background:${g('editor.lineHighlightBackground', 'transparent')};box-shadow:inset 0 0 0 1px ${g('editor.lineHighlightBorder', 'transparent')}}
  .num{width:54px;padding-right:18px;text-align:right;color:${g('editorLineNumber.foreground', '#858585')};flex:none}
  .cur .num{color:${g('editorLineNumber.activeForeground', fg)}}
  .ig{border-left:1px solid;display:inline-block;width:2ch}
  .sel{background:${g('editor.selectionBackground', '#264f78')};border-radius:2px}
  .selhl{background:${g('editor.selectionHighlightBackground', '#add6ff26')};border-radius:2px}
  .cursor{display:inline-block;width:2px;height:17px;vertical-align:-3px;background:${g('editorCursor.foreground', fg)}}
  .panel{background:${g('panel.background', c['editor.background'])};border-top:1px solid ${g('panel.border', '#80808059')};display:flex;flex-direction:column}
  .ptabs{display:flex;gap:22px;padding:0 20px;height:34px;align-items:center;font-size:11px;letter-spacing:.03em}
  .ptabs span{color:${g('panelTitle.inactiveForeground', fg)};padding:7px 0}
  .ptabs .on{color:${g('panelTitle.activeForeground', fg)};border-bottom:1px solid ${g('panelTitle.activeBorder', fg)}}
  .term{font:13px/19px "Cascadia Mono",Consolas,monospace;padding:2px 20px;color:${g('terminal.foreground', fg)};white-space:pre}
  .tcur{display:inline-block;width:8px;height:15px;vertical-align:-2px;background:${g('terminalCursor.foreground', fg)}}
  .status{background:${g('statusBar.background', '#007acc')};color:${g('statusBar.foreground', '#fff')};display:flex;align-items:center;font-size:12px}
  .status span{padding:0 9px}.status .rm{background:${g('statusBarItem.remoteBackground', '#16825d')};color:${g('statusBarItem.remoteForeground', '#fff')};height:100%;display:flex;align-items:center;padding:0 11px}
  .sp{flex:1}
  </style></head><body><div class="win">
  <div class="title"><div class="dots"><i style="background:${ansi('Red')}"></i><i style="background:${ansi('Yellow')}"></i><i style="background:${ansi('Green')}"></i></div>theme.service.ts — tanke-themes<span class="tag">${esc(label)}</span></div>
  <div class="main">
    <div class="act">
      <div class="on">${icon(ICONS.files, g('activityBar.foreground', fg))}</div>
      <div>${icon(ICONS.search, g('activityBar.inactiveForeground', fg + '66'))}</div>
      <div>${icon(ICONS.git, g('activityBar.inactiveForeground', fg + '66'))}<span class="bd">3</span></div>
      <div>${icon(ICONS.ext, g('activityBar.inactiveForeground', fg + '66'))}</div>
    </div>
    <div class="side"><h4>EXPLORER</h4><div class="sec">▾ TANKE-THEMES</div>
      ${tree.map(it => `<div class="it${it.active ? ' act2' : ''}${it.t === 'styles.scss' ? ' hov' : ''}" style="padding-left:${14 + it.d * 16}px${it.col && !it.active ? ';color:' + it.col : ''}"><span class="nm">${it.folder ? '▾ ' : ''}${it.t}</span>${it.badge ? `<span class="b" style="color:${it.active ? 'inherit' : it.col}">${it.badge}</span>` : ''}</div>`).join('')}
    </div>
    <div class="ed">
      <div class="tabs"><div class="tab on">theme.service.ts</div><div class="tab">app.component.html</div><div class="tab">tokens.ts</div></div>
      <div class="crumb">src › theme.service.ts › ThemeService › <b>load</b></div>
      <div class="code">${code.map(l => `<div class="ln${l.n === CURSOR_LINE ? ' cur' : ''}"><span class="num">${l.n}</span><span>${l.html}</span></div>`).join('')}</div>
      <div class="panel"><div class="ptabs"><span>PROBLEMS</span><span>OUTPUT</span><span class="on">TERMINAL</span></div>
        <div class="term"><span style="color:${ansi('Green')}">tanke</span> <span style="color:${ansi('Blue')}">~/tanke-themes</span> <span style="color:${ansi('Magenta')}">(master)</span> $ npm run build
<span style="color:${ansi('Green')}">✔ Compiled successfully</span> in 2.4s  <span style="color:${ansi('Cyan')}">dist/main.js</span>
<span style="color:${ansi('Yellow')}">⚠ 2 warnings</span>  <span style="color:${ansi('BrightBlack')}">run with --verbose for details</span>
<span style="color:${ansi('Red')}">✖ error TS2322:</span> Type 'string' is not assignable to type 'number'.
<span style="color:${ansi('Green')}">tanke</span> <span style="color:${ansi('Blue')}">~/tanke-themes</span> <span style="color:${ansi('Magenta')}">(master)</span> $ <span class="tcur"></span></div>
      </div>
    </div>
  </div>
  <div class="status"><span class="rm">⇄</span><span>⎇ master</span><span>⊗ 1  ⚠ 2</span><span class="sp"></span><span>Ln ${CURSOR_LINE}, Col 42</span><span>UTF-8</span><span>TypeScript</span></div>
  </div></body></html>`;
}

function iconHtml(accents) {
  const bars = accents.map(col => `<i style="background:${col}"></i>`).join('');
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
  *{margin:0;padding:0}html,body{width:256px;height:256px;background:transparent;overflow:hidden}
  .ic{width:256px;height:256px;border-radius:56px;background:linear-gradient(145deg,#1C1530 0%,#0B0E18 100%);display:flex;flex-direction:column;align-items:center;justify-content:center}
  .t{font:900 168px/1 "Segoe UI Black","Segoe UI",system-ui,sans-serif;background:linear-gradient(135deg,#00E5FF 0%,#A78BFA 50%,#FF4FA3 100%);-webkit-background-clip:text;background-clip:text;color:transparent;margin-top:-14px}
  .bars{display:flex;gap:9px;margin-top:6px}.bars i{display:block;width:26px;height:12px;border-radius:6px}
  </style></head><body><div class="ic"><div class="t">T</div><div class="bars">${bars}</div></div></body></html>`;
}

// ---------- Captura ----------
function findBrowser() {
  const candidates = [
    process.env.BROWSER_PATH,
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/microsoft-edge',
  ].filter(Boolean);
  const found = candidates.find(p => fs.existsSync(p));
  if (!found) throw new Error('No se encontró Edge ni Chrome. Define BROWSER_PATH.');
  return found;
}

function screenshot(browser, html, outFile, w, h, scale) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tanke-render-'));
  const htmlFile = path.join(tmp, 'page.html');
  fs.writeFileSync(htmlFile, html);
  execFileSync(browser, [
    '--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run', '--disable-extensions',
    `--user-data-dir=${path.join(tmp, 'profile')}`, '--default-background-color=00000000',
    `--force-device-scale-factor=${scale}`, `--window-size=${w},${h}`,
    `--screenshot=${outFile}`, 'file:///' + htmlFile.replace(/\\/g, '/'),
  ], { stdio: 'ignore', timeout: 60000 });
  fs.rmSync(tmp, { recursive: true, force: true });
  if (!fs.existsSync(outFile)) throw new Error('No se generó ' + outFile);
  console.log('  ' + path.relative(ROOT, outFile));
}

// Un color insignia por tema para las barras del ícono, ordenados como degradado.
const ICON_ACCENTS = [
  '#00E5FF', // Cyber Void
  '#7AA2F7', // Abyss Blue
  '#A78BFA', // Velvet Amethyst
  '#FF6FB5', // Neon Lilac
  '#FF8C6B', // Rose Dusk
  '#B0B0B0', // Ash Noir
];

const browser = findBrowser();
fs.mkdirSync(PREVIEWS, { recursive: true });
for (const t of pkg.contributes.themes) {
  const theme = stripJsonc(fs.readFileSync(path.join(ROOT, t.path), 'utf8'));
  const slug = path.basename(t.path).replace('-color-theme.json', '');
  screenshot(browser, previewHtml(theme, t.label), path.join(PREVIEWS, slug + '.png'), 1100, 640, 1.5);
}
screenshot(browser, iconHtml(ICON_ACCENTS), path.join(OUT, 'icon.png'), 256, 256, 1);
