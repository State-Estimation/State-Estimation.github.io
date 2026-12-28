'use strict';

const $ = (selector, context = document) => context.querySelector(selector);
const $$ = (selector, context = document) => [...context.querySelectorAll(selector)];
const esc = value => String(value).replace(/[&<>"']/g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[c]);
const pad = n => String(n).padStart(2, '0');
const clock = seconds => Math.floor(seconds / 60) + ':' + pad(Math.floor(seconds % 60));
const l = (zh, en) => ({zh, en});
let lang = 'zh';
try { if (localStorage.getItem('language') === 'en') lang = 'en'; } catch {}
const local = value => value?.[lang] ?? value;
let data;
const gallery = new Map();
const byId = id => data.tracks.find(track => track.id === id);
const clip = (track, id) => track.videos.find(video => video.id === id);

// Bind both strings once. Switching languages preserves active video, focus and scroll state.
const strings = [];
const bind = value => strings.push(value) - 1;
const txt = value => typeof value === 'object'
  ? `<span data-i="${bind(value)}">${esc(local(value))}</span>` : esc(value);
const tr = (zh, en) => txt(l(zh, en));
const attr = (key, value) => `data-${key}="${bind(value)}" ${key}="${esc(local(value))}"`;
const nameFor = value => attr('aria-label', value);
const paths = {
  copy: 'M9 8h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V10a2 2 0 0 1 2-2Zm7-4V2H5a2 2 0 0 0-2 2v12',
  arrow: 'M5 12h14m-6-6 6 6-6 6', down: 'M12 4v16m-7-7 7 7 7-7',
  up: 'M12 20V4m-7 7 7-7 7 7', external: 'M5 19 19 5M6 5h13v13',
  chevron: 'm6 9 6 6 6-6', next: 'm9 5 7 7-7 7', prev: 'm15 5-7 7 7 7',
  close: 'M5 5l14 14M5 19 19 5', menu: 'M3 6h18M3 12h18M3 18h18',
  wave: 'M2 12h4l3-9 5 18 3-12 2 3h3',
  focus: 'M8 3H4a1 1 0 0 0-1 1v4m13-5h4a1 1 0 0 1 1 1v4M3 16v4a1 1 0 0 0 1 1h4m13-5v4a1 1 0 0 1-1 1h-4M7 12a5 5 0 1 0 10 0 5 5 0 1 0-10 0',
  ball: 'M2 12a10 10 0 1 0 20 0 10 10 0 1 0-20 0M2 12A10 10 0 0 0 12 2m10 10a10 10 0 0 0-10 10',
  box: 'm12 2 9 5v10l-9 5-9-5V7l9-5Zm0 20V12m9-5-9 5-9-5m4.5-2.5 9 5',
  filter: 'M3 7h4m4 0h10M3 17h10m4 0h4M7 5h4v4H7zM13 15h4v4h-4z',
  layers: 'M2 7 12 2l10 5-10 5L2 7Zm0 5 10 5 10-5M2 17l10 5 10-5',
  mute: 'M3 9h4l5-4v14l-5-4H3zM16 10l5 5m0-5-5 5',
  expand: 'M3 9V3h6m6 0h6v6M3 15v6h6m12-6v6h-6',
  zoom: 'M3 10a7 7 0 1 0 14 0 7 7 0 1 0-14 0m12 5 6 6M7 10h6m-3-3v6',
  shrink: 'M3 10a7 7 0 1 0 14 0 7 7 0 1 0-14 0m12 5 6 6M7 10h6',
  reset: 'M3 12a9 9 0 1 1 3 6.7M3 5v7h7',
  star: 'm12 2 3.1 6.4 7 1-5.1 5 1.2 7-6.2-3.3-6.2 3.3 1.2-7-5.1-5 7-1Z',
  code: 'm7 7-5 5 5 5m10-10 5 5-5 5m-3-14-4 18',
  book: 'M5 18V5q0-2 2-2h12v18H7a2 2 0 0 1 0-4h12M9 7h6',
  play: 'M6 3.9q0-.9 1-.4l13 8q.9.5 0 1l-13 8q-1 .5-1-.4z',
  pause: 'M5 4h5v16H5zM14 4h5v16h-5z',
  github: 'M12 .8a11.5 11.5 0 0 0-3.64 22.41c.58 .1 .79-.25 .79-.56v-2.24c-3.21 .7-3.89-1.36-3.89-1.36-.52-1.34-1.28-1.69-1.28-1.69-1.05-.72 .08-.71 .08-.71 1.16 .08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36 .96 .1-.74 .4-1.25 .73-1.54-2.56-.29-5.25-1.28-5.25-5.7 0-1.26 .45-2.29 1.19-3.1-.12-.3-.52-1.47 .11-3.06 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18 .63 1.59 .23 2.76 .11 3.06 .74 .81 1.19 1.84 1.19 3.1 0 4.44-2.7 5.4-5.27 5.69 .41 .36 .78 1.06 .78 2.15v3.25c0 .31 .21 .67 .8 .56A11.5 11.5 0 0 0 12 .8Z'
};
function icon(key) {
  const solid = ['play','pause','github'].includes(key);
  return `<svg class="icon i-${key}" viewBox="0 0 24 24" aria-hidden="true" fill="${solid ? 'currentColor' : 'none'}" stroke="${solid ? 'none' : 'currentColor'}" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"><path d="${paths[key]}"/></svg>`;
}
const mark = `<svg class="mark" viewBox="0 0 40 40" fill="currentColor" aria-hidden="true">
  <path d="M20 1 38 11 20 21 2 11Z" fill="#285dee"/>
  <path d="M2 15 20 25 38 15v6L20 31 2 21Z" fill="#1d4ed8"/>
  <path d="M2 25 20 35 38 25v5L20 40 2 30Z" fill="#123aaf"/>
  <path d="m20 7 7 4-7 4-7-4Z" fill="white"/></svg>`;
const brand = () => `<a class="brand" href="#top">${mark}State Estimation</a>`;
const ext = 'target="_blank" rel="noopener noreferrer"';
const navItems = [
  ['top',l('概览','Overview')],['projects',l('研究项目','Projects')],
  ['research',l('实验展示','Experiments')],['open-source',l('开源仓库','Open source')],
  ['roadmap',l('后续计划','Roadmap')]
];
function header() {
  return `<a class="skip" href="#projects">${tr('跳到研究项目','Skip to projects')}</a>
  <header class="mast"><div class="wrap mast-inner">${brand()}
    <nav id="navigation" ${nameFor(l('主导航','Main navigation'))}>
      ${navItems.map(([id,title])=>`<a href="#${id}">${txt(title)}</a>`).join('')}
    </nav>
    <div class="utilities">
      <div class="language" role="group" aria-label="中文 / English">
        <button lang="zh-CN" data-lang="zh">中文</button><button lang="en" data-lang="en">EN</button>
      </div>
      <a href="${esc(data.meta.github)}" ${ext} class="github" aria-label="GitHub">${icon('github')}<span>GitHub</span>${icon('external')}</a>
      <button id="menu" aria-controls="navigation" aria-expanded="false" ${nameFor(l('导航菜单','Navigation menu'))}>${icon('menu')}</button>
    </div>
  </div></header>`;
}

const videoTag = (v, hero = false) => `<video ${hero ? 'id="reel" muted autoplay loop preload="metadata"' : 'controls preload="none"'} playsinline
  poster="${esc(v.poster)}" src="${esc(v.src)}" ${nameFor(v.title)}></video>`;
const crop = ({zoom=1, x=50, y=50, center=50}) =>
  `--zoom:${zoom};--x:${x}%;--y:${y}%;--offset:${(50-center)*(zoom-1)}%`;
function hero() {
  const {meta,heroReel,tracks,repos} = data;
  const [a,b,c] = meta.headline;
  const stats = [
    [tracks.length,l('旗舰项目','Flagship tracks')],[repos.length,l('开源仓库','Public repos')],
    [tracks.reduce((sum,t)=>sum+t.videos.length,0),l('演示视频','Demo videos')],['JSON',l('动态更新','Dynamic updates')]
  ];
  const first = heroReel[0];
  return `<main><section class="hero">
    <div class="wrap hero-layout">
      <div class="intro">
        <div class="eyebrow"><i></i>${txt(meta.eyebrow)}</div>
        <h1>${txt(a)}<br class="zh-break"> ${txt(b)}<em>${txt(c)}</em></h1>
        <p>${txt(meta.mission)}</p>
        <div class="actions">
          <a class="btn primary" href="#projects">${tr('探索项目','Explore projects')}${icon('down')}</a>
          <a class="btn" href="#open-source">${icon('code')}${tr('开源仓库','Open source')}</a>
        </div>
      </div>
      <dl class="stats">${stats.map(([value,label])=>`<div><dt>${txt(label)}</dt><dd>${value}</dd></div>`).join('')}</dl>
      <div class="screen" style="${crop(first)}">
        ${videoTag(clip(byId(first.track),first.video),true)}
        <div class="screen-top"><span><i></i>${tr('精选演示','Featured')} <b id="counter"></b></span><span>${icon('mute')}${tr('静音','Muted')}</span></div>
        <div class="overlay">
          <div class="screen-title"><strong id="reel-title"></strong><a id="reel-jump">${tr('查看项目','View project')}${icon('external')}</a></div>
          <div class="reel-controls">
            <button id="play"></button><span id="elapsed" class="mono">0:00</span>
            <input type="range" id="seek" min="0" max="100" step="0.01" value="0" ${nameFor(l('播放进度','Seek video'))}>
            <span id="duration" class="mono">0:00</span><button id="enlarge" ${nameFor(l('全屏播放','Fullscreen playback'))}>${icon('expand')}</button>
          </div>
        </div>
      </div>
      <div class="reel-tabs" role="group" ${nameFor(l('切换演示','Select demo'))}>
      ${heroReel.map((item,i)=>`<button data-reel="${i}" ${attr('title',item.title)}>${icon(item.icon || 'play')}${txt(item.label)}</button>`).join('')}
      </div>
    </div>
  </section>`;
}
const status = track => `<span class="badge ${track.status}"><i></i>${txt(data.meta.statuses[track.status])}</span>`;
function directory() {
  const filters = key => Object.entries(data.meta[key]).map(([id,title])=>
    `<button data-${key}="${id}" aria-pressed="${id==='all'}">${txt(title)}</button>`).join('');
  return `<section class="wrap directory" id="projects">
    <div class="directory-head"><h2>${tr('研究项目','Projects')} <small>/ ${pad(data.tracks.length)}</small></h2>
    <div class="filters">
      <div class="pills" role="group" ${nameFor(l('项目类别','Category'))}>${filters('categories')}</div>
      <details id="status-filter"><summary>${icon('filter')}<span id="status-label"></span>${icon('chevron')}</summary>
        <div>${filters('statuses')}</div>
      </details>
    </div></div>
    <div class="cards">${data.tracks.map(track=>{
      const cover = track.cover || {}, video = clip(track,cover.video) || track.videos[0];
      const metric = track.metrics[0];
      return `<a class="card" href="#${track.id}" data-track="${track.id}">
        <div class="cover" style="${crop(cover)}">
          <img src="${esc(video?.poster || track.figures[0].src)}" alt="">
          ${status(track)}
          ${video ? `<span class="num">${icon('play')}${pad(track.videos.length)}</span>` : ''}
        </div>
        <div class="card-info"><h3>${txt(track.name)}${icon('external')}</h3>
        <p>${txt(track.description)}</p>
        ${metric ? `<div class="highlight"><b>${esc(metric.value)}</b>${txt(metric.label)}</div>` : ''}</div>
      </a>`;
    }).join('')}</div>
    <div id="empty" hidden>${tr('没有符合条件的项目。','No matching projects.')} <button>${tr('重置筛选','Clear filters')}</button></div>
  </section>`;
}

function theater(track) {
  const v = track.videos[0];
  if (!v) return '';
  return `<section class="theater" data-player="${track.id}">
    <div class="stage"><div class="stage-screen">${videoTag(v)}</div>
      <div class="caption" aria-live="polite"><strong></strong><p></p></div>
    </div>
    <div class="playlist"><h4>${tr('演示列表','Playlist')} <span class="mono">${pad(track.videos.length)}</span></h4>
      <div class="clips">${track.videos.map((video,i)=>`
        <button data-clip="${i}">
          <span class="thumb"><img loading="lazy" src="${esc(video.poster)}" alt="">${icon('play')}</span>
          ${txt(video.title)}
        </button>`).join('')}
      </div>
    </div>
  </section>`;
}
function comparison(track) {
  const pair = track.comparison;
  if (!pair) return '';
  return `<section class="feature"><h3>${txt(pair.title)}</h3>
    <div class="compare">
      <div class="pair">${['before','after'].map(side=>`<div class="${side}">
        <h4>${txt(pair[side].label)}</h4>${videoTag(clip(track,pair[side].video))}
        <p class="mono">${txt(pair[side].detail)}</p>
      </div>`).join('')}</div>
      <div class="transport">
        <button class="both"></button>
        <button class="reset">${icon('reset')}${tr('同步重置','Sync reset')} 0:00</button>
        <div role="group" ${nameFor(l('同步倍速','Playback speed'))}>
          ${[.5,1,2].map(rate=>`<button data-speed="${rate}" aria-pressed="${rate===1}">${rate}×</button>`).join('')}
        </div>
      </div>
    </div></section>`;
}

function chartSVG(chart) {
  const text = (x,y,label,anchor='start',color='currentColor',bold=false) =>
    `<text x="${x}" y="${y}" text-anchor="${anchor}" fill="${color}" font-weight="${bold?700:500}">${esc(local(label))}</text>`;
  const rect = (x,y,w,h,c) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="${c}"/>`;
  const line = (x,y,x2,y2,c='#e2e7ef') => `<path d="M${x} ${y}L${x2} ${y2}" stroke="${c}" stroke-dasharray="4 4"/>`;
  const {values, labels} = chart;
  const blue='#1d4ed8', teal='#0f766e', grey='#64748b', court='#15803d';
  let content = '';
  if (chart.type === 'grouped') {
    const palette = ['#91a2bb',blue,teal];
    chart.legend.forEach((label,i)=>{
      const x = [6,160,350][i];
      content += rect(x,6,13,13,palette[i]) + text(x+19,18,label);
    });
    for (let n=0;n<=100;n+=25) content += line(120+n*3.45,35,120+n*3.45,265);
    chart.groups.forEach(({label,values},i)=>{
      const y = 41+i*79;
      content += text(0,y+34,label,'start','#334155',true);
      values.forEach((v,j)=>{
        content += rect(120,y+j*22,3.45*v,13,palette[j]);
        content += text(128+3.45*v,y+j*22+12,v.toFixed(2)+'%','start',j===2?teal:grey,j===2);
      });
    });
  } else if (chart.type === 'bars') {
    values.forEach((v,i)=>{
      const y=6+i*38, c=i>4?court:i>1?blue:grey;
      content += text(0,y+17,labels[i])+rect(142,y,316,21,'#f1f4f8')+rect(142,y,316*v/60,21,c)
        +text(532,y+17,v+'%','end',c,true);
    });
  } else {
    const max = Math.max(...values);
    const y = v => 244-(v-30)*4.1;
    const points=values.map((v,i)=>[56+i*88,y(v)]);
    for(let n=30;n<=80;n+=10) content += text(37,y(n)+5,n+'%','end',grey)+line(48,y(n),530,y(n));
    content += line(100,29,100,245,'#94a3b8');
    // Keep the open-loop baseline separate from the RTC sweep.
    const path = points.slice(1).map(([x,y],i)=>{
      if (!i) return `M${x} ${y}`;
      const [prevX,prevY]=points[i];
      return `C${prevX+32} ${prevY} ${x-32} ${y} ${x} ${y}`;
    }).join('');
    content += `<path d="${path} V244 H144Z" fill="#eff6ff"/><path d="${path}" stroke="${blue}" fill="none" stroke-width="3" stroke-linejoin="round"/>`;
    points.forEach(([x,y],i)=>{
      const color = !i?'#b91c1c':values[i]===max?teal:blue;
      content += `<circle cx="${x}" cy="${y}" r="7" fill="${color}" stroke="white" stroke-width="2"/>`
        +text(x,y-15,values[i].toFixed(1)+'%','middle',color,true)+text(x,272,labels[i],'middle');
    });
  }
  return `<svg role="img" class="chart" aria-label="${esc(local(chart.title))}" viewBox="0 0 540 282">${content}</svg>`;
}
function analysisPanel(track) {
  const {chart,findings,tables} = track;
  return `<div class="analysis ${chart?'':'wide'}">
    ${chart?`<figure class="plot"><h3>${txt(chart.title)}</h3>
      <button class="visual" data-gallery="${track.id}" data-index="0" ${nameFor(chart.title)}>
        <span data-chart="${track.id}">${chartSVG(chart)}</span>${icon('zoom')}
      </button><figcaption>${txt(chart.caption)}</figcaption></figure>`:''}
    <div class="findings">${findings.map((item,i)=>`<div>
      <h4><b>${pad(i+1)}</b>${txt(item.title)}</h4><p>${txt(item.body)}</p></div>`).join('')}
    </div>
  </div>
  ${tables.length?`<details class="bench"><summary>${icon('layers')}${tr('基准测试与实验数据','Benchmarks and results')}${icon('chevron')}</summary>
    ${tables.map(table=>`<div class="table-wrap" tabindex="0"><table><caption>${txt(table.title)}</caption>
      <thead><tr>${table.headers.map(cell=>`<th scope="col">${txt(cell)}</th>`).join('')}</tr></thead>
      <tbody>${table.rows.map(row=>`<tr>${row.map(cell=>`<td>${txt(cell)}</td>`).join('')}</tr>`).join('')}</tbody>
      </table></div>`).join('')}
    ${track.note?`<p>${txt(track.note)}</p>`:''}</details>`:''}`;
}
function geometry(track) {
  if (!track.lab) return '';
  const {title,caption,src}=track.lab;
  return `<section class="geometry">
    <div class="geometry-intro"><div>${icon('box')}<h3>${txt(title)}</h3><p>${txt(caption)}</p></div>
      <button class="btn primary" aria-expanded="false" aria-controls="lab-frame"></button>
      <a href="${esc(src)}" ${ext} class="btn">${tr('全屏打开','Open fullscreen')}${icon('expand')}</a>
    </div>
    <div id="lab-frame" hidden><iframe loading="lazy" data-src="${esc(src)}" ${attr('title',title)}></iframe></div>
  </section>`;
}

function artwork(item, full=false) {
  const alt=full ? `alt="${esc(local(item.title))}"` : attr('alt',item.title);
  return `<img ${full?'':'loading="lazy"'} src="${esc(item.src)}" ${alt}>`;
}

// The two labeled plots use the same geometry in both languages. Rebuild only
// their static drawing primitives and bind the translated labels as text.
const plots = new Map();
async function preparePlot(item) {
  const response = await fetch(item.src);
  if (!response.ok) return;
  const source = new DOMParser().parseFromString(await response.text(),'image/svg+xml');
  const svg = source.documentElement;
  if (svg.localName!=='svg') return;
  const labels = new Map(item.labels.map(pair=>[pair.en,pair]));
  const allowed = new Set(['svg','line','circle','polyline','rect','text']);
  const attrs = new Set(['viewBox','x','y','x1','y1','x2','y2','cx','cy','r','width','height',
    'points','transform','fill','stroke','stroke-width','stroke-dasharray','stroke-linecap',
    'stroke-linejoin','font-size','font-family','font-weight','text-anchor','dominant-baseline']);
  for (const el of [svg,...$$('*',svg)]) {
    if (!allowed.has(el.localName) || el.namespaceURI!==svg.namespaceURI) return;
    for (const a of [...el.attributes]) {
      if (!attrs.has(a.name) || /url\s*\(/i.test(a.value)) el.removeAttribute(a.name);
    }
    const pair=el.localName==='text' && labels.get(el.textContent);
    if (pair) el.setAttribute('data-i',bind(pair));
  }
  svg.setAttribute('role','img');
  svg.setAttribute('data-aria-label',bind(item.title));
  plots.set(item.src,svg);
  const preview=$$('.rail img').find(img=>img.getAttribute('src')===item.src);
  if (preview) preview.replaceWith(plotCopy(item));
}
function plotCopy(item) {
  const svg=document.importNode(plots.get(item.src),true);
  svg.setAttribute('aria-label',local(item.title));
  $$('[data-i]',svg).forEach(el=>el.textContent=local(strings[el.dataset.i]));
  return svg;
}
function figures(track) {
  if (!track.figures.length) return '';
  return `<section class="feature gallery">
    <div class="row"><h3>${tr('图表与图像','Figures and images')} <small>/ ${pad(track.figures.length)}</small></h3>
      <div class="rail-nav">
        <button data-step="-1" ${nameFor(l('向前滚动','Scroll back'))}>${icon('prev')}</button>
        <button data-step="1" ${nameFor(l('向后滚动','Scroll forward'))}>${icon('next')}</button>
      </div>
    </div>
    <div class="rail">${track.figures.map((item,i)=>`
      <button data-gallery="${track.id}" data-index="${i+Number(!!track.chart)}">
        <span class="visual">${artwork(item)}${icon('zoom')}</span>
        <strong>${txt(item.title)}</strong>${txt(item.caption)}
      </button>`).join('')}</div>
  </section>`;
}
function research() {
  return `<div id="research">${data.tracks.map((track,i)=>{
    gallery.set(track.id,track.chart ? [track.chart,...track.figures] : track.figures);
    return `<article id="${track.id}" class="project"><div class="wrap">
      <div class="kicker"><b>${tr('项目','Track')} ${pad(i+1)}</b>${status(track)}</div>
      <div class="project-head"><h2>${txt(track.name)}</h2><p>${txt(track.summary)}</p></div>
      <dl class="metrics">${track.metrics.map(m=>`<div><dt>${txt(m.label)}</dt><dd>${esc(m.value)}</dd></div>`).join('')}</dl>
      ${theater(track)}${comparison(track)}${analysisPanel(track)}${geometry(track)}${figures(track)}
      ${track.links.length ? `<div class="links">${track.links.map(({url,label})=>`<a class="btn" href="${esc(url)}" ${ext}>${txt(label)}${icon('external')}</a>`).join('')}</div>`:''}
    </div></article>`;
  }).join('')}</div>`;
}
function openSource() {
  const {github,repoPreview}=data.meta;
  gallery.set('repos',[repoPreview]);
  return `<section id="open-source"><div class="wrap">
    <div class="row"><h2>${tr('开源仓库','Open source')} <small>/ ${pad(data.repos.length)}</small></h2>
      <a class="btn" href="${esc(github)}" ${ext}>${icon('github')}GitHub${icon('external')}</a>
    </div>
    <div class="repo-grid">${data.repos.map((repo,i)=>`<div class="repo">
      <a href="${esc(github)}/${encodeURIComponent(repo.name)}" ${ext}>${icon('book')}<b>${esc(repo.name)}</b>${icon('external')}</a>
      ${i===1?`<button data-gallery="repos" data-index="0">${artwork(repoPreview)}${icon('zoom')}</button>`:''}
      <p>${txt(repo.description)}</p>
      <div class="repo-meta"><span>${txt(repo.language)}</span>
        <span>${icon('star')}${repo.stars}</span>
        <span>${tr('更新于','Updated')} ${esc(repo.updated)}</span>
      </div>
    </div>`).join('')}</div></div>
  </section>`;
}
function workflowCard() {
  const {title,description,commands}=data.roadmap.workflow;
  return `<section class="workflow" aria-labelledby="workflow-title">
    <div><h3 id="workflow-title">${icon('code')}${txt(title)}</h3>
    <p>${txt(description)}</p></div>
    <div class="workflow-cli">
      <ol>${commands.map(cmd=>`<li><code>${esc(cmd)}</code></li>`).join('')}</ol>
      <button type="button" id="copy-workflow">${icon('copy')}<span role="status"></span></button>
    </div>
  </section>`;
}

function workflowCopy() {
  const button=$('#copy-workflow');
  const commands=data.roadmap.workflow.commands.join('\n');
  const idle=l('复制','Copy');
  let label=idle, timer;
  const refresh=()=>$('span',button).textContent=local(label);
  translations.add(refresh);
  button.onclick=async()=>{
    let copied=false;
    try {
      await navigator.clipboard.writeText(commands);
      copied=true;
    } catch {
      const field=document.createElement('textarea');
      field.value=commands;
      field.readOnly=true;
      field.style.cssText='position:fixed;left:0;top:0;opacity:0';
      document.body.append(field);
      field.select();
      try { copied=document.execCommand('copy'); }
      catch { copied=false; }
      field.remove();
      button.focus({preventScroll:true});
    }
    clearTimeout(timer);
    label=copied ? l('已复制','Copied') : l('请手动复制','Copy manually');
    refresh();
    timer=setTimeout(()=>{label=idle;refresh();},2400);
  };
}

function ending() {
  return `<section id="roadmap" class="wrap"><h2>${txt(data.roadmap.caption)}</h2>
    <div class="upcoming">${data.tracks.map(t=>t.upcomingSlots.map(slot=>`
      <a href="#${t.id}"><small>${txt(data.roadmap.title)}</small>
      <strong>${txt(t.name)}</strong>${txt(slot)}</a>`).join('')).join('')}</div>
    ${workflowCard()}
    </section></main><footer><div class="wrap row">${brand()}
    <a href="#top">${tr('回到顶部','Back to top')}${icon('up')}</a></div></footer>`;
}

const translations = new Set();
function translate() {
  document.documentElement.lang=lang==='zh'?'zh-CN':'en';
  document.title=`${local(data.meta.title)} · ${data.meta.organization}`;
  $('meta[name="description"]').content=local(data.meta.mission);
  $$('[data-lang]').forEach(el=>el.setAttribute('aria-pressed',el.dataset.lang===lang));
  $$('[data-i]').forEach(el=>el.textContent=local(strings[el.dataset.i]));
  for (const key of ['aria-label','title','alt']) {
    $$('[data-'+key+']').forEach(el=>el.setAttribute(key,local(strings[el.getAttribute('data-'+key)])));
  }
  $$('[data-chart]').forEach(el=>el.innerHTML=chartSVG(byId(el.dataset.chart).chart));
  translations.forEach(render=>render());
}
function navigation() {
  const links = $$('#navigation a');
  const sections = links.map(a=>$(a.hash));
  function highlight() {
    const bottom = window.innerHeight+window.scrollY>=document.documentElement.scrollHeight-2;
    const active = bottom?sections.length-1:sections.reduce((last,el,i)=>el.getBoundingClientRect().top<=116?i:last,0);
    links.forEach((a,i)=>{
      if(i===active) a.setAttribute('aria-current','location');
      else a.removeAttribute('aria-current');
    });
  }
  window.addEventListener('scroll',highlight,{passive:true});
  window.addEventListener('resize',highlight);
  highlight();
  const menu=$('#menu'), status=$('#status-filter');
  const toggleMenu = on=>{
    $('#navigation').classList.toggle('opened',on);
    menu.setAttribute('aria-expanded',on);
    menu.innerHTML=icon(on?'close':'menu');
  };
  menu.onclick=()=>toggleMenu(menu.getAttribute('aria-expanded')!=='true');
  document.addEventListener('click',e=>{
    if(!e.composedPath().includes(menu) && menu.getAttribute('aria-expanded')==='true') toggleMenu(false);
    if(!status.contains(e.target)) status.open=false;
  });
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape') {toggleMenu(false);status.open=false;}
  });
  $$('[data-lang]').forEach(btn=>btn.onclick=()=>{
    if(lang===btn.dataset.lang) return;
    const anchor=$$('main section[id],article').filter(el=>el.getBoundingClientRect().top<=110).pop();
    const top=anchor?.getBoundingClientRect().top;
    lang=btn.dataset.lang;
    try { localStorage.setItem('language',lang); } catch {}
    translate();
    if(anchor) window.scrollBy({top:anchor.getBoundingClientRect().top-top,behavior:'instant'});
    highlight();
  });
}
function filters() {
  let category='all', status='all';
  const label=()=>$('#status-label').textContent=local(data.meta.statuses[status]);
  translations.add(label);
  function update() {
    let count=0;
    $$('.card').forEach(card=>{
      const track=byId(card.dataset.track);
      card.hidden=(category!=='all'&&!track.tags.includes(category))||(status!=='all'&&track.status!==status);
      if(!card.hidden) count++;
    });
    $('#empty').hidden=count!==0;
    $$('[data-categories]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.categories===category));
    $$('[data-statuses]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.statuses===status));
    $('#status-filter').open=false;
    label();
  }
  $$('[data-categories]').forEach(b=>b.onclick=()=>{category=b.dataset.categories;update();});
  $$('[data-statuses]').forEach(b=>b.onclick=()=>{status=b.dataset.statuses;update();});
  $('#empty button').onclick=()=>{category=status='all';update();};
}

function setClip(video,entry) {
  video.pause();
  video.setAttribute('poster',entry.poster);
  video.src=entry.src;
  video.load();
}
function reelPlayer() {
  const video=$('#reel'), seek=$('#seek'), play=$('#play');
  let current=0;
  const playLabel=()=>{
    play.innerHTML=icon(video.paused?'play':'pause');
    play.setAttribute('aria-label',local(video.paused?l('播放演示','Play reel'):l('暂停演示','Pause reel')));
  };
  const refresh=()=>{
    const item=data.heroReel[current];
    $('#reel-title').textContent=local(item.title);
    video.setAttribute('aria-label',local(item.title));
    playLabel();
  };
  translations.add(refresh);
  const progress=()=>{
    const duration=Number.isFinite(video.duration)?video.duration:0;
    $('#duration').textContent=clock(duration);
    $('#elapsed').textContent=clock(video.currentTime);
    seek.value=duration?100*video.currentTime/duration:0;
    seek.style.setProperty('--progress',seek.value+'%');
  };
  const select=i=>{
    const item=data.heroReel[i];
    if(i!==current) {
      current=i;
      setClip(video,clip(byId(item.track),item.video));
      video.play().catch(playLabel);
    }
    $('.screen').style.cssText=crop(item);
    $('.screen').classList.toggle('cropped',Boolean(item.zoom));
    $('#reel-jump').href='#'+item.track;
    $('#counter').textContent=pad(i+1)+' / '+pad(data.heroReel.length);
    $$('[data-reel]').forEach((b,j)=>b.setAttribute('aria-pressed',i===j));
    refresh();progress();
  };
  video.muted=true;
  video.onplay=video.onpause=playLabel;
  video.ontimeupdate=video.onloadedmetadata=progress;
  play.onclick=video.onclick=()=>video.paused?video.play().catch(playLabel):video.pause();
  seek.oninput=()=>{if(video.duration) video.currentTime=video.duration*seek.value/100;};
  $('#enlarge').onclick=async()=>{
    const screen=$('.screen');
    if (document.fullscreenElement) await document.exitFullscreen();
    else if(screen.requestFullscreen) await screen.requestFullscreen();
    else video.webkitEnterFullscreen?.();
  };
  $$('[data-reel]').forEach((b,i)=>b.onclick=()=>select(i));
  select(0);
}
function player(container) {
  const track=byId(container.dataset.player), video=$('video',container);
  let active=track.videos[0];
  const fitPoster=item=>{
    const probe=new Image();
    probe.onload=()=>{ if (item===active && !video.videoWidth) video.parentElement.classList.toggle('wide-clip', probe.naturalWidth > 2.4*probe.naturalHeight); };
    probe.src=item.poster;
  };
  const fitClip=()=>video.parentElement.classList.toggle('wide-clip', video.videoWidth > 2.4*video.videoHeight);
  video.addEventListener('loadedmetadata',fitClip);
  fitClip();
  fitPoster(active);
  const caption=()=>{
    $('.caption strong',container).textContent=local(active.title);
    $('.caption p',container).textContent=local(active.caption);
    video.setAttribute('aria-label',local(active.title));
  };
  translations.add(caption);
  const buttons=$$('[data-clip]',container);
  buttons.forEach((button,i)=>{
    button.setAttribute('aria-pressed',i===0);
    button.onclick=()=>{
      const next=track.videos[i];
      if(next!==active) {
        active=next;
        setClip(video,active);
        fitPoster(active);
        buttons.forEach(b=>b.setAttribute('aria-pressed',b===button));
        caption();
      }
      video.play().catch(()=>{});
    };
  });
}

// Native controls remain usable on either video. During playback, the first clip
// is the reference clock. A tolerance avoids repeated seeks from media events.
function syncComparison(el) {
  const videos=$$('video',el), [primary,secondary]=videos;
  const both=$('.both',el);
  let playing=false, timer, generation=0;
  function update() {
    const title=playing?l('同时暂停','Pause both'):l('同时播放','Play both');
    both.innerHTML=icon(playing?'pause':'play')+local(title);
  }
  translations.add(update);
  function rate(speed) {
    videos.forEach(v=>{if(v.playbackRate!==speed) v.playbackRate=speed;});
    $$('[data-speed]',el).forEach(b=>b.setAttribute('aria-pressed',Number(b.dataset.speed)===speed));
  }
  function pause() {
    playing=false;
    generation++;
    clearInterval(timer);
    videos.forEach(v=>v.pause());
    update();
  }
  function align(from,to,tolerance=0.055) {
    if(Math.abs(from.currentTime-to.currentTime)>tolerance) to.currentTime=from.currentTime;
  }
  async function play(from=primary) {
    if(playing) return;
    playing=true;
    const token=++generation;
    if(videos.some(v=>v.ended)) videos.forEach(v=>v.currentTime=0);
    else videos.forEach(v=>align(from,v));
    update();
    try {
      await Promise.all(videos.map(v=>v.play()));
      if(token!==generation) return;
      timer=setInterval(()=>{
        if(!videos.some(v=>v.seeking || v.readyState<3)) align(primary,secondary,0.10);
      },200);
    } catch {
      if(token===generation) pause();
    }
  }
  videos.forEach((v,i)=>{
    v.onplay=()=>{if(!v.paused) play(v);};
    v.onpause=()=>{if(v.paused&&playing) pause();};
    v.onended=pause;
    v.onseeking=()=>align(v,videos[1-i]);
    v.onratechange=()=>rate(v.playbackRate);
  });
  both.onclick=()=>playing?pause():play();
  $('.reset',el).onclick=()=>{pause();videos.forEach(v=>v.currentTime=0);};
  $$('[data-speed]',el).forEach(b=>b.onclick=()=>rate(Number(b.dataset.speed)));
}

function lightbox() {
  const dialog=$('#lightbox');
  let items, current;
  function show(index) {
    current=(index+items.length)%items.length;
    const item=items[current];
    const frame=$('.full-art',dialog);
    const zoom=$('.zoom',dialog);
    if (item.diagram) frame.replaceChildren(item.diagram);
    else if (plots.has(item.src)) frame.replaceChildren(plotCopy(item));
    else frame.innerHTML=item.type?chartSVG(item):artwork(item,true);
    const resize=on=>{
      frame.classList.toggle('zoomed',on);
      zoom.innerHTML=icon(on?'shrink':'zoom');
      zoom.setAttribute('aria-label',local(on?l('缩小','Zoom out'):l('放大','Zoom in')));
      frame.scrollTo(0,0);
    };
    resize(false);
    zoom.onclick=()=>resize(!frame.classList.contains('zoomed'));
    frame.onclick=e=>{if(e.target!==frame) zoom.click();};
    $('#lightbox-title').textContent=local(item.title);
    $('.light-caption',dialog).textContent=local(item.caption);
    $('.mono',dialog).textContent=pad(current+1)+' / '+pad(items.length);
    $$('[data-turn]',dialog).forEach(b=>b.hidden=items.length===1);
  }
  dialog.innerHTML=`<div class="light-head"><span class="mono"></span>
    <button class="zoom"></button><button class="close" autofocus ${nameFor(l('关闭','Close'))}>${icon('close')}</button></div>
    <div class="full-art"></div>
    <div class="light-foot"><button data-turn="-1" ${nameFor(l('上一张','Previous'))}>${icon('prev')}</button>
    <div><strong id="lightbox-title"></strong><p class="light-caption"></p></div>
    <button data-turn="1" ${nameFor(l('下一张','Next'))}>${icon('next')}</button></div>`;
  $$('[data-turn]',dialog).forEach(b=>b.onclick=()=>show(current+Number(b.dataset.turn)));
  dialog.onclick=e=>{
    if(e.target===dialog || e.target.matches('.full-art,.light-head,.light-foot') || e.target.closest('.close')) dialog.close();
  };
  dialog.onkeydown=e=>{
    if(e.key==='Escape') dialog.close();
    if(['ArrowLeft','ArrowRight'].includes(e.key)) {
      e.preventDefault();
      show(current+(e.key==='ArrowLeft'?-1:1));
    }
  };
  function open(group,index) {
    items=group;
    show(index);
    dialog.showModal();
  }
  $$('[data-gallery]').forEach(b=>b.onclick=()=>open(gallery.get(b.dataset.gallery),Number(b.dataset.index)));
  $$('.gallery').forEach(group=>{
    const rail=$('.rail',group);
    const [back,forward]=$$('[data-step]',group);
    const arrows=()=>{
      back.disabled=rail.scrollLeft<2;
      forward.disabled=rail.scrollWidth-rail.clientWidth-rail.scrollLeft<2;
    };
    [back,forward].forEach(b=>b.onclick=()=>{
      const width=rail.firstElementChild.offsetWidth+parseFloat(getComputedStyle(rail).columnGap);
      rail.scrollBy({left:width*Number(b.dataset.step)});
    });
    rail.onscroll=arrows;
    new ResizeObserver(arrows).observe(rail);
  });
  for (const track of data.tracks) {
    for (const item of track.figures) {
      if (item.labels && item.src.endsWith('.svg')) preparePlot(item).catch(()=>{/* Keep the original plot. */});
    }
  }
  return open;
}

// Localize the unmodified, same-origin teaching page, including its live readouts.
const labEnglish = {
  "ReAnchor 几何实验室 · 从一个像素到两条射线": "ReAnchor Geometry Lab · From one pixel to two rays",
  "一个像素，能告诉机器人什么？": "What can a pixel tell a robot?",
  "以同一处物体细节为例，先看头部如何定位，再看腕部如何匹配，最后看两台相机如何对齐。": "Follow a point on an object from the head camera to a matching wrist view, then align the two cameras.",
  "01　头部重投影": "01　Head reprojection",
  "02　腕部射线": "02　Wrist rays",
  "03　手眼标定": "03　Hand–eye calibration",
  "有深度的像素，能投到标准图的哪里？": "Where does a pixel with depth land in the reference image?",
  "固定当前图的中心像素 uₖ = 480。两台虚拟相机朝向相同，焦距 f = 500 px。当前相机 Hₖ 位于标准相机 H₀ 右侧时，横向偏移 b 为正。下图只截取画面中间 384 列。": "Fix the current center pixel at uₖ = 480. Both cameras face the same way with f = 500 px. Offset b is positive when Hₖ sits to the right of the reference H₀. Only the middle 384 columns are shown.",
  "当前头图 Vₖ": "Current head view Vₖ",
  "白色准星是目标点": "White crosshair marks the target",
  "投到 V₀ 的 Warp": "Warped to V₀",
  "标准视角示意图": "Reference view",
  "仅用于对照": "For comparison only",
  "浅灰竖线标记图像中心。近处蓝色物体和 2.5 m 远的背景移动量不同。粉色斜纹表示没有当前像素能填入的区域。": "The light gray line marks the center. The near blue object shifts differently from the background at 2.5 m. Pink hatching marks areas unseen in the current view.",
  "相机右移 b": "Rightward offset b",
  "前景光轴深度 Z": "Foreground depth Z",
  "默认例子": "Default",
  "深度减半": "Halve depth",
  "视角重合": "Align views",
  "b 和 Z 代入公式时都用米。移动 b，注意空洞换边。把 Z 减半，像素偏移会翻倍。这里使用平行光轴、无畸变和纯横移，前景的三维宽度固定为 18 cm。": "Use meters for b and Z. Change b to move the holes to the other side. Halving Z doubles the pixel shift. This model assumes parallel axes, no distortion, lateral translation and an 18 cm wide foreground object.",
  "重投影的限制": "Limits of reprojection",
  "若多个点落到同一像素，就保留离标准相机最近的点。当前相机从未拍到的壁面细节，单靠换坐标无法恢复。第三行由已知的模拟场景单独绘制。": "When multiple points share a pixel, keep the nearest one. Changing coordinates cannot recover wall details the camera never saw. The third row renders the simulated scene independently.",
  "没有腕部深度，如何判断两处图像可能对应？": "Can two views match without wrist depth?",
  "固定用第一节的默认例子。物体点 P 在 H₀ 下的坐标为 (0.05, 0, 1) m。蓝线来自标准头图，绿线来自腕图。先让腕部相机沿视线移动，再让它向下偏移。": "Use the first example with P at (0.05, 0, 1) m in H₀. The blue ray starts at the head camera, the green ray at the wrist. Move the wrist camera along the ray, then down.",
  "斜投影视图，Y 轴沿相机向下方向。粉色虚线是两条射线在三维空间的间距。二维画面里线条相交，也可能只是投影重合。": "In this oblique projection, Y points down. The dashed pink line measures separation in 3D. Projected lines can cross without the rays meeting.",
  "沿腕部视线移动": "Along wrist ray",
  "沿 +Y 向下偏移": "Down along +Y",
  "看向同一点": "Same point",
  "沿线前移": "Move forward",
  "错开 8 cm": "Offset 8 cm",
  "d 是单位方向，o 是腕相机光心，m = o × d。沿 d 移动光心时，m 保持不变。这里的参数都在代码限定的射线距离区间内，距离项忽略数值稳定用的极小量。": "For unit direction d and wrist optical center o, the moment m = o × d stays fixed as o moves along d. Values stay within the example’s ray distance limits. The distance term omits a small numerical stabilizer.",
  "为什么还要看图像内容？": "Why compare appearance too?",
  "一条射线上可能有不同物体，交会位置也可能被遮挡。几何只影响注意力打分。模型还会比较外观，并让头部与腕部候选共同竞争。": "Different objects may lie on one ray, and the intersection may be hidden. Geometry affects attention scores. Appearance also matters as head and wrist candidates compete.",
  "手眼标定如何找出相机装在哪里？": "How does hand–eye calibration locate a camera?",
  "两次观测同一块固定板。末端 E 的位置与朝向已知。这里简化成只求沿末端前方的安装距离 L，模拟真值为 8 cm。调整估计值，让两次反推的标定板中心重合。": "Observe a fixed board twice with known end-effector poses E. Solve only for the forward mounting distance L. The simulated value is 8 cm. Adjust the estimate until both reconstructed centers agree.",
  "蓝色和绿色代表两次拍摄。粗线是末端到实际光心 C 的固定偏移，实心圆是观测反推的板中心，黑色十字是真实位置。为便于理解，图中显示了实际光心和真值。": "Blue and green show two observations. Thick lines mark the offset to optical center C, solid circles show reconstructed board centers, and the black cross indicates ground truth.",
  "估计安装距离 L": "Estimated offset L",
  "第二次末端朝向": "Second orientation",
  "估短 4 cm": "4 cm short",
  "正确安装值": "True offset",
  "只平移": "Translate only",
  "两次估计的板中心距离": "Distance between estimated centers",
  "第一姿态为 +30°。点击“只平移”后继续调 L。即使安装距离错了，两次反推也能一起偏到同一个错误位置。此时，仅凭两次结果一致无法求出 L。": "The first pose is +30°. Choose Translate only and vary L. Both estimates may agree at the same wrong position. Agreement alone cannot determine L.",
  "实机需解六个自由度": "Real calibration has six degrees of freedom",
  "这个平面例子只演示一个平移参数，假定相机与末端同向且始终能观察板心。真实标定需包含绕不同轴的旋转，并用未参与求解的新姿态验收。": "This planar example varies one translation, assumes aligned orientations and keeps the board center in view. Real calibration needs rotations about different axes and validation on held-out poses.",
  "本地交互教学示例 · 数值由几何公式生成，未读取任何机器人测量值。三个实验独立，改变上一节的滑块不会改变下一节。": "This local demonstration uses geometric formulas, with no robot measurements. The sliders in each experiment are independent.",
  "对应实现": "Implementation",
  "当前视角下的前景和背景": "Foreground and background in the current view",
  "带深度测试的重投影和未覆盖区": "Depth-tested reprojection and holes",
  "直接从标准视角看到的场景": "Direct reference view",
  "标准头部射线与手腕射线的三维斜投影": "Oblique view of head and wrist rays",
  "两个末端姿态下对固定标定板中心的反推": "Board centers reconstructed from two poses",
  "腕线最近点": "Nearest",
  "P  ·  物体点": "P · Object",
  "H₀  ·  标准光心": "H₀ · Head",
  "C  ·  腕部光心": "C · Wrist",
  "三维斜投影": "Oblique view",
  "同一块固定板": "Fixed board",
  "两次朝向相同，改 L 不会改变这个距离。": "Orientations agree. Changing L leaves this distance unchanged.",
  "板心重合，估计值也与真值一致。": "Centers coincide and the estimate matches ground truth.",
  "两个姿态下的估计没有对上，试着把距离调到 8 cm。": "The estimates differ. Try 8 cm."
};
function translateLab(frame) {
  const doc=frame.contentDocument;
  if(!doc?.querySelector('#warp')) return;
  doc.documentElement.lang=lang==='en'?'en':'zh-CN';
  const walker=doc.createTreeWalker(doc.documentElement,NodeFilter.SHOW_TEXT);
  while(walker.nextNode()) {
    const node=walker.currentNode;
    if(node.parentNode.matches('script,style')) continue;
    const original=node.originalText ?? node.data.trim();
    if(!/[一-龥]/.test(original)) continue;
    node.originalText=original;
    const translated=labEnglish[original] ?? original
      .replace(/前景偏移 (.+) px，背景偏移 (.+) px。/,'Foreground $1 px, background $2 px')
      .replace(/空洞 (\d+) 列/,'Holes in $1 columns')
      .replace('最近距离 ','Closest distance ')
      .replace('归一化距离','Normalized distance').replace('，越小越相容。',', smaller is a closer match.');
    node.data=' '+(lang==='en'?translated:original)+' ';
  }
  $$('[aria-label]',doc).forEach(el=>{
    el.originalLabel ??= el.getAttribute('aria-label');
    el.setAttribute('aria-label',lang==='en'?labEnglish[el.originalLabel]:el.originalLabel);
  });
  $('.tag',doc).textContent=lang==='zh'?'ReAnchor  /  几何实验室':'REANCHOR  /  GEOMETRY LAB';
}
function labControls(openGallery) {
  const frame=$('#lab-frame iframe'), panel=$('#lab-frame');
  if(!frame) return;
  const toggle=$('.geometry button'), full=$('.geometry a');
  const update=()=>{
    toggle.setAttribute('aria-expanded',!panel.hidden);
    toggle.innerHTML=local(panel.hidden?l('展开实验室','Expand lab'):l('收起实验室','Collapse lab'))+icon('chevron');
  };
  frame.onload=()=>{
    const doc=frame.contentDocument;
    if (!doc?.querySelector('#warp')) return;
    translateLab(frame);
    for(const type of ['input','click']) doc.addEventListener(type,()=>translateLab(frame));
    // Snapshot the diagrams at the current slider positions for inspection.
    const plots=$$('figure svg,figure canvas',doc);
    plots.forEach((plot,index)=>{
      plot.setAttribute('tabindex','0');
      plot.style.cursor='zoom-in';
      const inspect=async()=>{
        const snapshots=plots.map(p=>{
          const diagram=p.cloneNode(true);
          diagram.removeAttribute('tabindex');
          diagram.removeAttribute('id');
          diagram.removeAttribute('style');
          diagram.classList.add('diagram');
          if (p.tagName==='CANVAS') diagram.getContext('2d').drawImage(p,0,0);
          return {diagram,title:p.getAttribute('aria-label'),caption:$('figcaption',p.closest('figure')).textContent};
        });
        if (document.fullscreenElement===frame) await document.exitFullscreen();
        openGallery(snapshots,index);
      };
      plot.onclick=inspect;
      plot.onkeydown=e=>{
        if(e.key==='Enter'||e.key===' ') {e.preventDefault();inspect();}
      };
    });
  };
  function expand() {
    if(!frame.hasAttribute('src')) frame.src=frame.dataset.src;
    panel.hidden=false;
    update();
  }
  toggle.onclick=()=>{
    if(panel.hidden) expand();
    else {panel.hidden=true;update();}
  };
  full.onclick=async e=>{
    if(!document.fullscreenEnabled) return;
    e.preventDefault();
    expand();
    try {await frame.requestFullscreen();}
    catch {window.open(full.href,'_blank','noopener');}
  };
  translations.add(()=>{update();translateLab(frame);});
}

async function init() {
  const result=await fetch('./data/demos.json');
  if(!result.ok) throw new Error('Catalog unavailable');
  data=await result.json();
  $('#site').innerHTML=header()+hero()+directory()+research()+openSource()+ending();
  filters();
  workflowCopy();
  reelPlayer();
  $$('.theater').forEach(player);
  $$('.compare').forEach(syncComparison);
  const openGallery=lightbox();
  labControls(openGallery);
  translate();
  navigation();
  const target=document.getElementById(location.hash.slice(1));
  if(target) target.scrollIntoView({behavior:'instant'});
}
init().catch(()=>{
  document.documentElement.lang=lang;
  $('#site').innerHTML=`<main class="loading"><h1>State Estimation</h1>
    <p>${local(l('演示目录加载失败。请在站点根目录启动本地服务，再从浏览器访问。','The demo catalog could not load. Start a local server in the site root and open the page through it.'))}</p>
    <code>python3 -m http.server</code></main>`;
});
