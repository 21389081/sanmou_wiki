import type { Metadata } from 'next';
import { getGenerals } from '@/lib/api';
import BattlefieldPrototype from './prototype';
import data from './prototype-data.json';

export const metadata: Metadata = {
    title: '戰場環境 · 版型預覽｜三謀資料庫',
    robots: { index: false, follow: false },
};

// PROTOTYPE — three layout explorations on /battlefield-prototype?variant=A|B|C.
// Uses a frozen CSV snapshot; the existing catalogue supplies portraits only.
export default async function BattlefieldPrototypePage() {
    const generals = await getGenerals().catch(() => []);
    const portraits: Record<string, string> = {};
    for (const season of data) {
        for (const lineup of season.lineups) {
            for (const hero of lineup.heroes) {
                const matching = generals.filter(g => g.name === hero.name);
                const general = matching.find(g => g.tactic_name === hero.tactics[0]) ?? matching[0];
                if (general?.avatar) portraits[hero.id] = general.avatar;
            }
        }
    }
    return <BattlefieldPrototype seasons={data} portraits={portraits} />;
}
