import 'server-only';

import { createAdminClient } from '../supabase/admin';
import { aggregateBattlefield, compareBattlefieldSeasons } from '../battlefield';
import type { BattleRow, BattlefieldReport } from '../battlefield';
import { getGenerals } from './generals';

const PAGE_SIZE = 500;
const battleColumns = [
    'id', 'season', 'winner',
    ...['attacker', 'defender'].flatMap(side => [
        side + '_formation',
        ...[1, 2, 3].flatMap(position => [
            side + '_hero_' + position + '_id',
            side + '_hero_' + position + '_name',
            ...[1, 2, 3].map(slot => side + '_hero_' + position + '_tactic_' + slot),
        ]),
    ]),
].join(',');

/**
 * The private battle table is only read on the server. Browser clients receive
 * aggregate counts, never raw reports or the elevated Supabase key.
 * Cursor pagination reads through the API row cap without deduplicating battleID.
 */
async function readBattlePages(columns: string, season?: string): Promise<BattleRow[]> {
    const supabase = createAdminClient();
    const rows: BattleRow[] = [];
    let afterId: string | number | undefined;
    while (true) {
        let query = supabase.from('battle_info').select(columns).order('id').limit(PAGE_SIZE);
        if (season !== undefined) query = query.eq('season', season);
        if (afterId !== undefined) query = query.gt('id', afterId);
        const { data, error } = await query;
        if (error) throw new Error('Failed to read battle_info: ' + error.message);
        if (!data?.length) break;
        // Explicit projections above define the database row shape.
        const page = data as unknown as BattleRow[];
        rows.push(...page);
        const nextId = page[page.length - 1].id;
        if (nextId === undefined || nextId === afterId) {
            throw new Error('battle_info pagination did not advance');
        }
        afterId = nextId;
    }
    return rows;
}

export async function getBattlefieldSeasons(): Promise<string[]> {
    const rows = await readBattlePages('id,season');
    return [...new Set(rows.map(row => row.season).filter((season): season is string => Boolean(season?.trim())))]
        .sort(compareBattlefieldSeasons);
}

export async function getBattlefieldReport(season: string): Promise<BattlefieldReport> {
    const [rows, generals] = await Promise.all([
        readBattlePages(battleColumns, season),
        getGenerals(),
    ]);
    const report = aggregateBattlefield(rows, season);
    const byName = new Map(generals.map(general => [general.name.toLowerCase(), general]));
    const byTactic = new Map(generals.map(general => [general.tactic_name, general]));
    const decorate = (hero: BattlefieldReport['lineups'][number]['heroes'][number]) => {
        const general = byName.get(hero.name.toLowerCase()) ?? byTactic.get(hero.innateTactic);
        return { ...hero, avatar: general?.avatar ?? '' };
    };
    return {
        ...report,
        lineups: report.lineups.map(lineup => ({
            ...lineup,
            heroes: lineup.heroes.map(decorate),
            variants: lineup.variants.map(variant => ({
                ...variant,
                heroes: variant.heroes.map(decorate),
            })),
        })),
    };
}
