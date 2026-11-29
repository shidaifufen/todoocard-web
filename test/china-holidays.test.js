import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const RealDate = Date;
const realFetch = globalThis.fetch;
const fixtures = Object.fromEntries(await Promise.all([2026, 2027].map(async year =>
  [year, JSON.parse(await readFile(new URL('../online/holidays-cn/' + year + '.json', import.meta.url), 'utf8'))])));
class Clock extends RealDate {
  constructor(...args) { super(...(args.length ? args : ['2026-11-29T07:46:00Z'])); }
  static now() { return new RealDate('2026-11-29T07:46:00Z').getTime(); }
}
const reply = data => new Response(JSON.stringify(data), { headers: { 'content-type': 'application/json' } });

test('web holiday queries default to mainland China, accept Chinese aliases and use published fallback dates', async () => {
  globalThis.Date = Clock;
  const requests = [];
  globalThis.fetch = async address => {
    requests.push(String(address));
    if (String(address).startsWith('https://timor.tech/')) throw Error('domestic service unavailable');
    const year = Number(String(address).match(/(202[67])\.json/)?.[1]);
    if (fixtures[year]) return reply(fixtures[year]);
    throw Error('unexpected request ' + address);
  };
  try {
    const { findItems } = await import('../online/sources.js?cn-fallback-test');
    for (const query of ['', '中国', '中国内地', '中国大陆', '大陆', '内地', 'China', 'CN']) {
      const [item] = await findItems('holidays', query);
      assert.equal(item.region, 'CN');
      assert.equal(item.remaining, 33);
      assert.equal(item.periods[0].name, '元旦');
      assert.equal(item.periods[0].length, 3);
      assert.equal(item.periods[1].name, '春节');
      assert.equal(item.periods[1].length, 9);
    }
    assert.ok(requests.some(address => address.startsWith('https://timor.tech/')));
    assert.ok(requests.some(address => address.startsWith('https://shidaifufen.github.io/todoocard-eink/holidays-cn/')));
  } finally { globalThis.Date = RealDate; globalThis.fetch = realFetch; }
});

test('mainland domestic API works and Hong Kong still uses its original service', async () => {
  globalThis.Date = Clock;
  const requests = [];
  globalThis.fetch = async address => {
    const link = String(address);
    requests.push(link);
    if (link.startsWith('https://timor.tech/')) {
      const year = Number(link.slice(-4));
      return reply({ code: 0, holiday: Object.fromEntries(fixtures[year].days.map(d =>
        [d.date, { name: d.name, date: d.date, holiday: d.isOffDay }])) });
    }
    if (link.includes('date.nager.at')) return reply([
      { date: '2026-12-25', localName: '圣诞节', global: true },
      { date: '2026-12-26', localName: '圣诞节翌日', global: true },
      { date: '2027-01-01', localName: '元旦', global: true },
      { date: '2027-02-06', localName: '春节', global: true },
    ]);
    throw Error('unexpected request ' + link);
  };
  try {
    const { findItems } = await import('../online/sources.js?cn-live-test');
    assert.equal((await findItems('holidays', '中国'))[0].remaining, 33);
    const [hk] = await findItems('holidays', '香港');
    assert.equal(hk.by, '中国香港');
    assert.ok(requests.some(link => link.endsWith('/2026/HK')));
    assert.equal(requests.filter(link => link.includes('shidaifufen.github.io')).length, 0);
  } finally { globalThis.Date = RealDate; globalThis.fetch = realFetch; }
});
