export const MIN_BATTLEFIELD_APPEARANCES = 10;
export const MIN_BATTLEFIELD_DECISIVE_BATTLES = 10;

export type BattleRow = {
    id: number | string;
    season: string | null;
    winner: string | null;
    [column: string]: string | number | null;
};

export type BattlefieldCounts = {
    appearances: number;
    wins: number;
    losses: number;
};

export type BattlefieldHero = {
    id: string;
    name: string;
    tactics: string[];
    innateTactic: string;
    avatar: string;
};

export type BattlefieldVariant = BattlefieldCounts & {
    id: string;
    heroes: BattlefieldHero[];
};

export type BattlefieldLineup = BattlefieldCounts & {
    id: string;
    heroes: BattlefieldHero[];
    formation: string;
    variants: BattlefieldVariant[];
};

export type BattlefieldReport = {
    season: string;
    totalAppearances: number;
    lineups: BattlefieldLineup[];
};

export function battlefieldWinRate(counts: BattlefieldCounts): number | null {
    const decisiveBattles = counts.wins + counts.losses;
    return decisiveBattles >= MIN_BATTLEFIELD_DECISIVE_BATTLES
        ? counts.wins / decisiveBattles
        : null;
}

export function compareBattlefieldSeasons(a: string, b: string): number {
    return b.localeCompare(a, 'en', { numeric: true });
}

function readHeroes(row: BattleRow, side: 'attacker' | 'defender'): BattlefieldHero[] {
    const heroes = [1, 2, 3].map(position => {
        const prefix = side + '_hero_' + position;
        const id = row[prefix + '_id'];
        const name = String(row[prefix + '_name'] ?? '').trim();
        const tactics = [1, 2, 3].map(slot => String(row[prefix + '_tactic_' + slot] ?? '').trim());
        if (id === null || id === undefined || String(id).trim() === '' || !name || tactics.some(tactic => !tactic)) {
            throw new Error('Incomplete battlefield hero in battle row ' + row.id + ', ' + prefix);
        }
        const innateTactic = tactics[0];
        return {
            id: String(id),
            name,
            innateTactic,
            tactics: [innateTactic, ...tactics.slice(1).sort((a, b) => a.localeCompare(b, 'zh-Hant'))],
            avatar: '',
        };
    }).sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true }));
    if (new Set(heroes.map(hero => hero.id)).size !== 3) {
        throw new Error('Duplicate battlefield heroes in battle row ' + row.id);
    }
    return heroes;
}

/**
 * Each row contributes two appearances, including mirrors and draws.
 * Apply visibility thresholds only after every row in the season is counted.
 * Source battleID is deliberately unused: it is not a reliable deduplication key.
 */
export function aggregateBattlefield(rows: Iterable<BattleRow>, season: string): BattlefieldReport {
    type AccumulatedLineup = Omit<BattlefieldLineup, 'variants'> & {
        variants: Map<string, BattlefieldVariant>;
    };
    const lineups = new Map<string, AccumulatedLineup>();
    let totalAppearances = 0;

    for (const row of rows) {
        if (row.season !== season) continue;
        if (row.winner !== 'attacker' && row.winner !== 'defender' && row.winner !== 'draw') {
            throw new Error('Invalid battlefield winner in battle row ' + row.id);
        }
        totalAppearances += 2;
        for (const side of ['attacker', 'defender'] as const) {
            const heroes = readHeroes(row, side);
            const formation = String(row[side + '_formation'] ?? '').trim();
            if (!formation) throw new Error('Missing formation in battle row ' + row.id);
            const lineupId = JSON.stringify([heroes.map(hero => hero.id), formation]);
            let lineup = lineups.get(lineupId);
            if (!lineup) {
                lineup = { id: lineupId, heroes, formation, appearances: 0, wins: 0, losses: 0, variants: new Map() };
                lineups.set(lineupId, lineup);
            }
            // Sort complete tactic sets per hero; ownership remains part of the identity.
            const variantId = JSON.stringify(heroes.map(hero => [hero.id, [...hero.tactics].sort()]));
            let variant = lineup.variants.get(variantId);
            if (!variant) {
                variant = { id: variantId, heroes, appearances: 0, wins: 0, losses: 0 };
                lineup.variants.set(variantId, variant);
            }
            for (const counts of [lineup, variant]) {
                counts.appearances++;
                if (row.winner === side) counts.wins++;
                else if (row.winner !== 'draw') counts.losses++;
            }
        }
    }

    const compareAppearances = (a: BattlefieldCounts & { id: string }, b: BattlefieldCounts & { id: string }) =>
        b.appearances - a.appearances || a.id.localeCompare(b.id);

    return {
        season,
        totalAppearances,
        lineups: [...lineups.values()]
            .filter(lineup => lineup.appearances >= MIN_BATTLEFIELD_APPEARANCES)
            .sort(compareAppearances)
            .map(lineup => ({
                ...lineup,
                variants: [...lineup.variants.values()]
                    .filter(variant => variant.appearances >= MIN_BATTLEFIELD_APPEARANCES)
                    .sort(compareAppearances),
            })),
    };
}
