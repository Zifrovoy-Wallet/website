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
const SCREENS = {
  stocks: { title: 'Акции', body:
    `<section class="zf-card zf-has-stamp zp-amt" style="position:relative">{{STAMP}}<p class="zp-label" style="width:max-content">Общий баланс акций</p><span class="zf-amount is-review"><span class="zf-amount__int">1${N}284</span><span class="zf-amount__part">,60</span><span class="zf-amount__part">${N}$</span></span><p class="zp-pnlline">${chg('up', `+9,84${N}$ (+0,77${N}%)`)} <span class="c-text2">сегодня</span></p></section>
     <div style="display:flex;gap:8px;margin-top:16px"><button class="zf-btn zf-btn--lit" style="flex:1"><span class="zf-btn__press"></span><span class="zf-btn__label">Купить</span></button><button class="zf-btn zf-btn--secondary" style="flex:1"><span class="zf-btn__label">Продать</span></button></div>
     ${sec('Ваши акции', 'Изменение за день')}<div class="zf-rows is-plain">
     ${row(well('NVDA'), 'NVIDIA', `NVDA · 2,4${N}акции`, `412,80${N}$`, chg('up', `+1,92${N}%`))}
     ${row(well('AAPL'), 'Apple', `AAPL · 1,5${N}акции`, `341,25${N}$`, chg('down', `−0,41${N}%`))}
     ${row(well('SPY'), 'SPDR S&amp;P 500 ETF', `SPY · 0,5${N}акции`, `298,10${N}$`, chg('up', `+0,38${N}%`))}
     ${row(well('TSLA'), 'Tesla', `TSLA · 0,8${N}акции`, `232,45${N}$`, chg('up', `+2,10${N}%`))}
     </div><p class="zf-provider" style="margin-top:16px"><svg class="zi zi-info" width="16" height="16" viewBox="0 0 24 24"><use href="#zi-info"></use></svg><span>Акции США в виде токенов. Доступны не во всех регионах.</span></p>` },
  copyspot: { title: 'Копировать спот-трейдеров', sub: 'Основной', body:
    `${chips(['Base', 'Ethereum', 'Polygon', 'Arbitrum'])}${sec('Копировать трейдера')}${info('Выберите трейдера, и его следующие сделки будут копироваться для вас в рамках заданного бюджета.')}<div class="zf-rows is-plain">
     ${row('{{ID0:40}}', `Трейдер #6415 ${tag('A')}`, `4 из 4 недель в плюсе`, `104 сделки`, `<span class="c-text2">88${N}% прибыльных</span>`)}
     ${row('{{ID1:40}}', `Трейдер #3071 ${tag('B')}`, `3 из 4 недель в плюсе`, `61 сделка`, `<span class="c-text2">74${N}% прибыльных</span>`)}
     ${row('{{ID2:40}}', `Трейдер #8370 ${tag('B')}`, `3 из 4 недель в плюсе`, `212 сделок`, `<span class="c-text2">69${N}% прибыльных</span>`)}
     ${row('{{ID3:40}}', `Трейдер #6996 ${tag('C')}`, `2 из 4 недель в плюсе`, `47 сделок`, `<span class="c-text2">62${N}% прибыльных</span>`)}
     ${row('{{ID4:40}}', `Трейдер #2390 ${tag('C')}`, `2 из 4 недель в плюсе`, `93 сделки`, `<span class="c-text2">58${N}% прибыльных</span>`)}
     </div>` },
  predict: { title: 'Копировать прогнозистов', sub: 'Polymarket', body:
    `${chips(['7${N}дн.'.replace('${N}', N), `30${N}дн.`, 'Всё время'])}${sec('Прогнозисты')}${info('Копируются ставки выбранного прогнозиста в рамках вашего бюджета. Прошлые результаты не обещают будущих.')}<div class="zf-rows is-plain">
     ${row('{{ID2:40}}', 'Прогнозист #2204', `212 рынков`, `64${N}%`, `<span class="c-text2">исходов верны</span>`)}
     ${row('{{ID4:40}}', 'Прогнозист #5117', `148 рынков`, `61${N}%`, `<span class="c-text2">исходов верны</span>`)}
     ${row('{{ID0:40}}', 'Прогнозист #0932', `86 рынков`, `59${N}%`, `<span class="c-text2">исходов верны</span>`)}
     ${row('{{ID3:40}}', 'Прогнозист #7740', `305 рынков`, `57${N}%`, `<span class="c-text2">исходов верны</span>`)}
     ${row('{{ID1:40}}', 'Прогнозист #4468', `97 рынков`, `55${N}%`, `<span class="c-text2">исходов верны</span>`)}
     </div>` },
  strategies: { title: 'Сейфы', sub: 'Hyperliquid', body:
    `${chips(['В тренде', 'Ваши депозиты'])}${sec('Сейфы', 'Доход за месяц')}<div class="zf-rows is-plain">
     ${row('{{ID1:40}}', 'Hyperliquidity Provider', `1${N}316 дней`, `139,6${N}млн${N}$`, chg('up', `+1,24${N}%`))}
     ${row('{{ID3:40}}', 'Сейф #4821', `468 дней`, `8,5${N}млн${N}$`, chg('up', `+3,10${N}%`))}
     ${row('{{ID0:40}}', 'Сейф #1907', `885 дней`, `8,1${N}млн${N}$`, chg('down', `−2,71${N}%`))}
     ${row('{{ID4:40}}', 'Сейф #3355', `176 дней`, `4,2${N}млн${N}$`, chg('down', `−4,77${N}%`))}
     ${row('{{ID2:40}}', 'Сейф #7012', `610 дней`, `2,7${N}млн${N}$`, chg('up', `+0,86${N}%`))}
     </div><p class="zf-provider" style="margin-top:16px"><svg class="zi zi-info" width="16" height="16" viewBox="0 0 24 24"><use href="#zi-info"></use></svg><span>Сейфами управляют сторонние трейдеры на Hyperliquid. Доход не гарантирован.</span></p>` },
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
  });
  console.log('id plates:', await p.evaluate(() => window.__ids.length));
  for (const [name, sc] of Object.entries(SCREENS)) {
    for (let k = 0; k < 2; k++) {
      const ph = phones.nth(k);
      await ph.evaluate((root, sc) => {
        const ids = window.__ids;
        const html = sc.body.replace(/\{\{STAMP\}\}/g, window.__stamp).replace(/\{\{ID(\d+):(\d+)\}\}/g, (m, i, s) => `<svg class="zf-id" width="${s}" height="${s}" viewBox="0 0 40 40">${ids[(+i) % ids.length]}</svg>`);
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
