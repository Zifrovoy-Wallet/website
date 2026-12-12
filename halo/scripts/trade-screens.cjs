const { chromium } = require('/Users/baller/zifra-e2e/board-extract/node_modules/playwright');
const out = process.argv[2];
const N = '&nbsp;';
const chg = (dir, t) => `<span class="zf-chg is-${dir}"><span class="zf-tri">${dir === 'up' ? '▲' : '▼'}</span>${N}${t}</span>`;
const row = (lead, title, sub, val, sub2) => `<div class="zf-row"><span class="zf-row__lead">${lead}</span><span class="zf-row__main"><span class="zf-row__title">${title}</span><span class="zf-row__sub">${sub}</span></span><span class="zf-row__end"><span class="zf-row__value">${val}</span><span class="zf-row__chg">${sub2}</span></span></div>`;
const well = (t) => `<span class="zf-well" style="width:40px;height:40px;font:600 10.5px/1 Inter,sans-serif;letter-spacing:.02em;color:var(--text1)">${t}</span>`;
const info = (t) => `<p class="zf-provider" style="margin:12px 0 4px"><svg class="zi zi-info" width="16" height="16" viewBox="0 0 24 24"><use href="#zi-info"></use></svg><span>${t}</span></p>`;
const sec = (t, meta) => `<div class="zf-sechead" style="margin-top:24px"><h3 class="zf-sechead__title">${t}</h3>${meta ? `<span class="zf-sechead__meta">${meta}</span>` : ''}</div><div style="height:8px"></div>`;
const chips = (a) => `<div class="zf-chips" role="group" style="margin-top:4px">${a.map((c, i) => `<button class="zf-chip${i ? '' : ' is-on'}">${c}</button>`).join('')}</div>`;
const tag = (t) => `<span class="zf-nettab">${t}</span>`;
const news = (i, title, sum, time, src) => `<div class="zf-row" style="align-items:flex-start;padding:10px 0"><span class="zf-row__lead" style="flex:0 0 84px;width:84px;height:60px;margin-right:4px"><span style="display:grid;place-items:center;width:84px;height:60px;border-radius:12px;background:var(--idPlate);overflow:hidden">{{ID${i}:44}}</span></span><span class="zf-row__main"><span class="zf-row__title" style="white-space:normal;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden">${title}</span><span class="zf-row__sub" style="white-space:normal;display:block;margin-top:2px">${sum}</span><span class="zf-row__sub" style="margin-top:4px"><span>${time}</span>${tag(src)}</span></span></div>`;
const LOGOS = require('./trade-logos.json'); // single-colour marks from simple-icons, drawn on the monochrome coin disc
const logo = (n) => `<svg class="zf-coin" width="40" height="40" viewBox="0 0 40 40"><circle cx="20" cy="20" r="20" style="fill:var(--coinDisc)"></circle><g style="fill:var(--coinGlyph)" transform="translate(10.4 10.4) scale(0.8)"><path d="${LOGOS[n]}"></path></g></svg>`;
const meter = (n) => `<svg class="zf-meter" width="86" height="5" viewBox="0 0 86 5">${Array.from({ length: 10 }, (_, i) => i < n ? `<circle cx="${2.5 + i * 9}" cy="2.5" r="2.5" style="fill:var(--text1)"></circle>` : `<circle cx="${2.5 + i * 9}" cy="2.5" r="2" fill="none" style="stroke:var(--lineStrong)" stroke-width="1"></circle>`).join('')}</svg>`;
const bet = (q, side, pct, stake) => `<section class="zf-card" style="padding:14px 16px 12px;margin-top:8px"><p style="margin:0;font:600 15px/20px Inter,sans-serif;color:var(--text1)">${q}</p><div style="display:flex;align-items:center;justify-content:space-between;margin-top:12px"><span style="display:flex;align-items:center;gap:8px;font:500 13px/18px Inter,sans-serif;color:var(--text2)">${tag(side)}<span>вероятность ${pct}${N}%</span></span>${meter(Math.round(pct / 10))}</div><div class="zt-rule" style="margin:12px 0 10px"></div><div style="display:flex;justify-content:space-between;font:500 13px/18px Inter,sans-serif"><span style="color:var(--text2)">Ваша ставка</span><span style="color:var(--text1);font-variant-numeric:tabular-nums">${stake}${N}$</span></div></section>`;
const stat = (k, v, s) => `<div style="flex:1;min-width:0"><p class="zp-label" style="margin:0">${k}</p><p style="margin:6px 0 2px;font:600 19px/24px Inter,sans-serif;color:var(--text1);font-variant-numeric:tabular-nums">${v}</p><p style="margin:0;font:400 12px/16px Inter,sans-serif;color:var(--text2)">${s}</p></div>`;
const amountCard = (label, int, part, line) => `<section class="zf-card zf-has-stamp zp-amt" style="position:relative">{{STAMP}}<p class="zp-label" style="width:max-content">${label}</p><span class="zf-amount is-review"><span class="zf-amount__int">${int}</span><span class="zf-amount__part">${part}</span></span><p class="zp-pnlline">${line}</p></section>`;
const kv = (k, v) => `<div class="zf-kv"><span class="zf-kv__k">${k}</span><span class="zf-kv__v">${v}</span></div>`;
const btns = (a, b) => `<div style="display:flex;gap:8px;margin-top:16px"><button class="zf-btn zf-btn--lit" style="flex:1"><span class="zf-btn__press"></span><span class="zf-btn__label">${a}</span></button><button class="zf-btn zf-btn--secondary" style="flex:1"><span class="zf-btn__label">${b}</span></button></div>`;
// a calm 30-day line with the board's dotted fill
const chart = (() => {
  const W = 358, H = 132, pts = []; let v = 0.42, seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let i = 0; i <= 44; i++) { v += (rnd() - 0.44) * 0.075; v = Math.max(0.12, Math.min(0.9, v)); pts.push([+(i * W / 44).toFixed(1), +(H - 8 - v * (H - 24)).toFixed(1)]); }
  const line = pts.map((p, i) => (i ? 'L' : 'M') + p[0] + ' ' + p[1]).join('');
  return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" style="display:block;margin:8px 0 12px"><defs><pattern id="vdots" width="5" height="5" patternUnits="userSpaceOnUse"><circle cx="1.2" cy="1.2" r="0.85" style="fill:var(--text3)"></circle></pattern></defs><path d="${line}L${W} ${H}L0 ${H}Z" fill="url(#vdots)"></path><path d="${line}" fill="none" style="stroke:var(--text1)" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="round"></path><circle cx="${pts[44][0] - 2}" cy="${pts[44][1]}" r="3.5" style="fill:var(--text1)"></circle></svg>`;
})();
const SCREENS = {
  stocks: { title: 'Акции', body:
    `${amountCard('Общий баланс акций', `1${N}284`, `,60${N}$`, `${chg('up', `+9,84${N}$ (+0,77${N}%)`)} <span class="c-text2">сегодня</span>`)}
     ${btns('Купить', 'Продать')}
     ${sec('Ваши акции', 'Изменение за день')}<div class="zf-rows is-plain">
     ${row(logo('nvidia'), 'NVIDIA', `NVDA · 2,4${N}акции`, `412,80${N}$`, chg('up', `+1,92${N}%`))}
     ${row(logo('apple'), 'Apple', `AAPL · 1,5${N}акции`, `341,25${N}$`, chg('down', `−0,41${N}%`))}
     ${row(logo('meta'), 'Meta', `META · 0,5${N}акции`, `298,10${N}$`, chg('up', `+0,38${N}%`))}
     ${row(logo('tesla'), 'Tesla', `TSLA · 0,8${N}акции`, `232,45${N}$`, chg('up', `+2,10${N}%`))}
     </div><p class="zf-provider" style="margin-top:16px"><svg class="zi zi-info" width="16" height="16" viewBox="0 0 24 24"><use href="#zi-info"></use></svg><span>Акции США в виде токенов. Доступны не во всех регионах.</span></p>` },
  // predictions: open positions as cards, each with its outcome and a ten-dot probability meter
  predict: { title: 'Прогнозы', sub: 'Polymarket', body:
    `${amountCard('В прогнозах', `125`, `,00${N}$`, `<span class="c-text2">3${N}открытые позиции</span>`)}
     ${sec('Открытые позиции')}
     ${bet('ФРС снизит ставку до конца квартала?', 'Да', 62, '50,00')}
     ${bet('Биткоин будет выше 100${N}000${N}$ к концу года?'.split('${N}').join(N), 'Нет', 55, '40,00')}
     ${bet('ETH вырастет сильнее BTC за этот месяц?', 'Да', 31, '35,00')}
     ${info('Исход рынка не гарантирован. Ставку можно потерять полностью.')}` },
  // copy spot: one trader being copied, seen through the budget and limits you set
  copyspot: { title: 'Трейдер #6415', sub: 'Спот · Base', body:
    `${amountCard('Бюджет копирования', `180`, `,00${N}$`, `<span class="c-text2">из 300,00${N}$ · копирование идёт</span>`)}
     <section class="zf-card" style="display:flex;gap:14px;padding:14px 16px;margin-top:12px">${stat('На сделку', `25${N}$`, 'ваш лимит')}${stat('Скопировано', '12', 'сделок')}${stat('Пропущено', '2', 'сверх лимита')}</section>
     ${sec('Куплено по его сделкам')}<div class="zf-rows is-plain">
     ${row('{{COIN0:40}}', 'Ethereum', `0,021${N}ETH`, `68,20${N}$`, chg('up', `+1,20${N}%`))}
     ${row(well('AERO'), 'Aerodrome', `61${N}AERO`, `84,10${N}$`, chg('down', `−2,30${N}%`))}
     ${row(well('cbBTC'), 'Coinbase BTC', `0,0004${N}cbBTC`, `27,70${N}$`, chg('up', `+0,40${N}%`))}
     </div><button class="zf-btn zf-btn--secondary" style="width:100%;margin-top:20px"><span class="zf-btn__label">Перестать копировать</span></button>` },
  // strategies: one Hyperliquid vault, with its value chart and terms
  strategies: { title: 'Hyperliquidity Provider', sub: 'Сейф · Hyperliquid', body:
    `<div class="zp-chead" style="margin-top:4px"><span class="zp-label">Стоимость сейфа · 30${N}дней</span></div><p style="margin:6px 0 0;font:600 28px/34px 'Inter Display',Inter,sans-serif;letter-spacing:-.01em;color:var(--text1);font-variant-numeric:tabular-nums">139,6${N}млн${N}$</p>
     ${chart}${chips([`7${N}дн.`, `30${N}дн.`, 'Всё время']).replace('zf-chip is-on', 'zf-chip').replace('">30', ' is-on">30')}
     <section class="zf-card zp-card zp-kvs" style="margin-top:16px;padding-bottom:0"><div class="zf-card__head"><h3 class="zf-card__title">Условия</h3></div>${kv('Ваш депозит', `500,00${N}$`)}${kv('За месяц', `+1,24${N}%`)}${kv('Возраст сейфа', `1${N}316 дней`)}${kv('Вывод средств', `через 4${N}дня`)}</section>
     ${btns('Внести', 'Вывести')}${info('Сейфом управляет протокол Hyperliquid. Доход не гарантирован.')}` },
  news: { title: 'Новости рынка', body:
    `<h3 class="zfs-day">Сегодня</h3><div class="zf-rows is-plain">
     ${news(0, 'Что двигало рынок сегодня: главное за три минуты', 'Биткоин, ставки и объёмы торгов', '12:30', 'Обзор')}
     ${news(1, 'Ethereum: что изменит следующее обновление сети', 'Комиссии, скорость и стейкинг', '08:49', 'Разбор')}
     ${news(2, 'Стейблкоины: куда идут переводы', 'Сети и объёмы за неделю', '01:46', 'Обзор')}
     </div><h3 class="zfs-day">Вчера</h3><div class="zf-rows is-plain">
     ${news(3, 'Итоги недели на рынке', 'Кто вырос, кто упал и почему', '22:35', 'Итоги')}
     ${news(4, 'Перпы: как читать ставку финансирования', 'Коротко о том, за что вы платите', '18:10', 'Разбор')}
     </div>` },
};
(async () => {
  const b = await chromium.launch({ executablePath: process.env.HOME + '/Library/Caches/ms-playwright/chromium-1071/chrome-mac/Chromium.app/Contents/MacOS/Chromium' });
  const p = await b.newPage({ viewport: { width: 1400, height: 1000 }, deviceScaleFactor: 2.5507 });
  await p.goto('file://' + process.env.HOME + '/Desktop/dev projects/zifrovoy-print-direction/board/Zifrovoy Print direction_files/saved_resource.html', { waitUntil: 'load' });
  await p.waitForTimeout(3000);
  const click = async (t) => { await p.locator('button', { hasText: new RegExp('^' + t + '$') }).first().click(); await p.waitForTimeout(600); };
  await click('Still'); await click('Both'); await click('RU');
  const phones = p.locator('[data-screen="perps-position"]');
  for (let k = 0; k < 2; k++) { await phones.nth(k).scrollIntoViewIfNeeded(); await p.waitForTimeout(900); }
  await p.evaluate(() => {
    const seen = new Set(); window.__ids = [];
    document.querySelectorAll('svg.zf-id').forEach(s => { const h = s.innerHTML; if (s.getAttribute('viewBox') === '0 0 40 40' && /<rect width="40"/.test(h) && (h.match(/<circle/g) || []).length > 18 && !seen.has(h)) { seen.add(h); window.__ids.push(h); } });
    window.__stamp = document.querySelector('[data-screen="perps-position"] .zf-stamp').outerHTML;
    window.__coins = [...document.querySelectorAll('[data-screen="trade-hub"] svg.zf-coin')].map(c => c.innerHTML);
  });
  console.log('id plates:', await p.evaluate(() => window.__ids.length));
  for (const [name, sc] of Object.entries(SCREENS)) {
    for (let k = 0; k < 2; k++) {
      const ph = phones.nth(k);
      await ph.evaluate((root, sc) => {
        const ids = window.__ids;
        const html = sc.body.replace(/\{\{STAMP\}\}/g, window.__stamp).replace(/\{\{COIN(\d+):(\d+)\}\}/g, (m, i, z) => `<svg class="zf-coin" width="${z}" height="${z}" viewBox="0 0 40 40">${window.__coins[+i]}</svg>`).replace(/\{\{ID(\d+):(\d+)\}\}/g, (m, i, s) => `<svg class="zf-id" width="${s}" height="${s}" viewBox="0 0 40 40">${ids[(+i) % ids.length]}</svg>`);
        root.querySelector('.zf-header__title').innerHTML = sc.title + (sc.sub ? `<span class="zf-header__sub">${sc.sub}</span>` : '');
        const f = root.querySelector('.zf-footer'); if (f) f.remove();
        const sc0 = root.querySelector('.zf-scroll'); sc0.scrollTop = 0;
        sc0.innerHTML = `<div class="zp-in" style="padding-bottom:40px">${html}</div>`;
      }, sc);
      await ph.scrollIntoViewIfNeeded(); await p.waitForTimeout(700);
      await ph.screenshot({ path: `${out}/${name}-${k ? 'light' : 'dark'}.png` });
    }
    console.log('drawn', name);
  }
  await b.close();
})().catch(e => { console.error(String(e).slice(0, 900)); process.exit(1); });
