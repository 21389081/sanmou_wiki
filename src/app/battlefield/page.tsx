import type { Metadata } from 'next';
import { getBattlefieldReport, getBattlefieldSeasons } from '@/lib/api/battlefield';
import BattlefieldContent from './battlefield-content';

const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://sanmou-wiki.vercel.app';

export const metadata: Metadata = {
    title: '戰場環境 | 三謀資料庫',
    description: '依賽季觀察《三國：謀定天下》陣容登場率、勝率與常見配法，查看武將組合、陣型及完整戰法配置。',
    alternates: { canonical: baseUrl + '/battlefield' },
    openGraph: {
        title: '戰場環境 | 三謀資料庫',
        description: '查看當季主流陣容、登場率、勝率與配法變體。',
        url: baseUrl + '/battlefield',
        siteName: '三謀資料庫',
        locale: 'zh_TW',
        type: 'website',
    },
};

export const dynamic = 'force-dynamic';

export default async function BattlefieldPage({
    searchParams,
}: {
    searchParams: Promise<{ season?: string | string[] }>;
}) {
    const [seasons, params] = await Promise.all([getBattlefieldSeasons(), searchParams]);
    const requestedSeason = typeof params.season === 'string' ? params.season : undefined;
    const season = requestedSeason && seasons.includes(requestedSeason) ? requestedSeason : seasons[0];
    const report = season
        ? await getBattlefieldReport(season)
        : { season: '', totalAppearances: 0, lineups: [] };

    return <BattlefieldContent key={season ?? 'empty'} seasons={seasons} report={report} />;
}
