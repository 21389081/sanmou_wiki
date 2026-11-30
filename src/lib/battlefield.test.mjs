import test from 'node:test';
import assert from 'node:assert/strict';
import { aggregateBattlefield, battlefieldWinRate, compareBattlefieldSeasons } from './battlefield.ts';

const heroes = (start) => [0, 1, 2].map(n => ({
    id: start + n,
    name: '武將' + (start + n),
    tactics: ['自帶' + n, '選配甲' + n, '選配乙' + n],
}));
const A = heroes(1);
const B = heroes(11);
const C = heroes(21);
const D = heroes(31);

function battle(id, attacker = A, defender = B, options = {}) {
    const row = {
        id, battleID: '1.03103E+13', season: options.season ?? 'S7',
        winner: options.winner ?? 'attacker',
        attacker_formation: options.attackerFormation ?? '偃月陣',
        defender_formation: options.defenderFormation ?? '偃月陣',
    };
    for (const [side, members] of [['attacker', attacker], ['defender', defender]]) {
        members.forEach((hero, i) => {
            const prefix = side + '_hero_' + (i + 1);
            row[prefix + '_id'] = hero.id;
            row[prefix + '_name'] = hero.name;
            hero.tactics.forEach((tactic, j) => { row[prefix + '_tactic_' + (j + 1)] = tactic; });
        });
    }
    return row;
}
const repeat = (n, create) => Array.from({length: n}, (_, i) => create(i + 1));
const lineupWith = (report, id) => report.lineups.find(l => l.heroes.some(h => h.id === String(id)));

test('season isolation and hidden lineups retain the full denominator; repeated battleID is counted', () => {
    const report = aggregateBattlefield([
        ...repeat(10, id => battle(id)),
        ...repeat(9, id => battle(id + 10, C, D)),
        ...repeat(20, id => battle(id + 100, A, B, {season: 'S8', winner: 'defender'})),
    ], 'S7');
    assert.equal(report.totalAppearances, 38);
    assert.equal(report.lineups.length, 2);
    assert.equal(lineupWith(report, 1).appearances, 10);
    assert.equal(lineupWith(report, 1).wins, 10);
    assert.equal(lineupWith(report, 11).losses, 10);
    assert.equal(battlefieldWinRate(lineupWith(report, 1)), 1);
});

test('mirror match counts two appearances and one win plus one loss per decided battle', () => {
    const report = aggregateBattlefield(repeat(5, id => battle(id, A, A)), 'S7');
    assert.equal(report.lineups.length, 1);
    const lineup = report.lineups[0];
    assert.deepEqual([lineup.appearances, lineup.wins, lineup.losses], [10, 5, 5]);
    assert.equal(battlefieldWinRate(lineup), .5);
});

test('draws remain separate rows and count toward appearances, never decisive results', () => {
    const rows = repeat(5, id => battle(id, A, A, {winner: 'draw'}));
    const report = aggregateBattlefield(rows, 'S7');
    assert.equal(report.totalAppearances, 10);
    assert.equal(report.lineups[0].appearances, 10);
    assert.equal(battlefieldWinRate(report.lineups[0]), null);
    assert.equal(battlefieldWinRate({appearances: 20, wins: 6, losses: 3}), null);
    assert.equal(battlefieldWinRate({appearances: 20, wins: 6, losses: 4}), .6);
});

test('hero positions and tactic permutations merge; a different formation stays separate', () => {
    const swapped = [...A].reverse().map(hero => ({...hero, tactics: [...hero.tactics].reverse()}));
    const report = aggregateBattlefield([
        ...repeat(5, id => battle(id, A)),
        ...repeat(5, id => battle(id + 5, swapped)),
        ...repeat(10, id => battle(id + 10, A, B, {attackerFormation: '魚鱗陣'})),
    ], 'S7');
    const a = report.lineups.filter(l => l.heroes[0].id === '1');
    assert.equal(a.length, 2);
    for (const lineup of a) {
        assert.equal(lineup.appearances, 10);
        assert.equal(lineup.variants.length, 1);
        assert.equal(lineup.variants[0].appearances, 10);
    }
});

test('different tactics and tactic ownership create different variants; hidden variants stay in parent count', () => {
    const changed = structuredClone(A);
    changed[0].tactics[1] = '新戰法';
    const reassigned = structuredClone(A);
    [reassigned[0].tactics[1], reassigned[1].tactics[1]] = [reassigned[1].tactics[1], reassigned[0].tactics[1]];
    const report = aggregateBattlefield([
        ...repeat(10, id => battle(id, A)),
        ...repeat(10, id => battle(id + 10, reassigned)),
        ...repeat(9, id => battle(id + 20, changed)),
    ], 'S7');
    const lineup = lineupWith(report, 1);
    assert.equal(lineup.appearances, 29);
    assert.equal(lineup.variants.length, 2);
    assert.equal(lineup.variants.reduce((sum, v) => sum + v.appearances, 0), 20);
    assert.equal(lineup.variants[0].appearances / lineup.appearances, 10 / 29);
});

test('more than 1000 battle rows are aggregated without a fixture-sized limit', () => {
    const report = aggregateBattlefield(repeat(1001, id => battle(id)), 'S7');
    assert.equal(report.totalAppearances, 2002);
    assert.equal(lineupWith(report, 1).wins, 1001);
    assert.equal(lineupWith(report, 11).losses, 1001);
});

test('empty seasons, numeric season sorting and invalid results have explicit behavior', () => {
    assert.deepEqual(aggregateBattlefield([], 'S7'), {season: 'S7', totalAppearances: 0, lineups: []});
    assert.deepEqual(['S7', 'S10', 'S9'].sort(compareBattlefieldSeasons), ['S10', 'S9', 'S7']);
    assert.throws(() => aggregateBattlefield([battle(1, A, B, {winner: 'unknown'})], 'S7'), /Invalid battlefield winner/);
});
