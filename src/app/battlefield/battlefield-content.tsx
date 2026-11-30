'use client';

import { useState, useTransition } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { ArrowDownWideNarrow, ChevronDown, Info, Loader2, Search, Swords, X } from 'lucide-react';
import { battlefieldWinRate } from '@/lib/battlefield';
import type { BattlefieldCounts, BattlefieldHero, BattlefieldLineup, BattlefieldReport } from '@/lib/battlefield';
import styles from './battlefield.module.css';

type SortOrder = 'appearance' | 'win';
const percent = (numerator: number, denominator: number) =>
    denominator > 0 ? (numerator / denominator * 100).toFixed(1) + '%' : '—';
const winLabel = (counts: BattlefieldCounts) => {
    const rate = battlefieldWinRate(counts);
    return rate === null ? '樣本不足' : (rate * 100).toFixed(1) + '%';
};

function HeroPortrait({ hero, small = false }: { hero: BattlefieldHero; small?: boolean }) {
    const [failed, setFailed] = useState(false);
    return <div className={small ? styles.smallPortrait : styles.portrait}>
        {hero.avatar && !failed ? (
            <Image
                src={hero.avatar}
                alt=''
                fill
                sizes={small ? '28px' : '(max-width: 760px) 48px, 52px'}
                className={styles.portraitImage}
                onError={() => setFailed(true)}
            />
        ) : <span aria-hidden='true'>{hero.name.slice(0, 1)}</span>}
    </div>;
}

function Heroes({ heroes }: { heroes: BattlefieldHero[] }) {
    return <div className={styles.heroes}>
        {heroes.map(hero => <div className={styles.hero} key={hero.id}>
            <HeroPortrait hero={hero} />
            <span>{hero.name}</span>
        </div>)}
    </div>;
}

function Metrics({ lineup, totalAppearances }: { lineup: BattlefieldLineup; totalAppearances: number }) {
    const rate = battlefieldWinRate(lineup);
    return <div className={styles.metrics}>
        <div>
            <span className={styles.metricLabel}>登場率</span>
            <strong className={styles.gold}>{percent(lineup.appearances, totalAppearances)}</strong>
            <small>{lineup.appearances.toLocaleString()} 次登場</small>
        </div>
        <div>
            <span className={styles.metricLabel}>勝率</span>
            <strong className={rate !== null && rate >= .5 ? styles.positive : rate === null ? styles.insufficient : ''}>
                {winLabel(lineup)}
            </strong>
            <small>{lineup.wins.toLocaleString()} 勝 · {lineup.losses.toLocaleString()} 敗</small>
        </div>
    </div>;
}

function TacticVariants({ lineup }: { lineup: BattlefieldLineup }) {
    return <div className={styles.variantPanel}>
        <div className={styles.variantHeading}>
            <div>
                <span className={styles.eyebrow}>TACTIC VARIATIONS</span>
                <h3>配法變體 <span>{lineup.variants.length}</span></h3>
            </div>
            <span className={styles.subtle}>依陣容內占比排序</span>
        </div>
        {lineup.variants.length === 0 && <p className={styles.emptyVariants}>此陣容尚無登場至少10次的配法</p>}
        {lineup.variants.map((variant, index) => <section className={styles.variant} key={variant.id} aria-label={'配法 ' + (index + 1)}>
            <div className={styles.variantTop}>
                <h4 className={styles.variantName}>配法 {String(index + 1).padStart(2, '0')}</h4>
                <div>
                    <span>陣容內占比 <b className={styles.gold}>{percent(variant.appearances, lineup.appearances)}</b></span>
                    <span>勝率 <b>{winLabel(variant)}</b></span>
                    <span className={styles.subtle}>{variant.appearances.toLocaleString()} 次登場</span>
                </div>
            </div>
            <div className={styles.tacticGrid}>
                {variant.heroes.map(hero => <div className={styles.tacticHero} key={hero.id}>
                    <div className={styles.tacticHeroName}>
                        <HeroPortrait hero={hero} small />
                        <span>{hero.name}</span>
                    </div>
                    <div className={styles.tactics}>
                        {hero.tactics.map((tactic, slot) => <span key={slot} className={tactic === hero.innateTactic ? styles.innate : ''}>{tactic}</span>)}
                    </div>
                </div>)}
            </div>
        </section>)}
        <p className={styles.variantNote}>僅顯示登場至少10次的配法</p>
    </div>;
}

function LineupRow({ lineup, rank, totalAppearances, expanded, onToggle }: {
    lineup: BattlefieldLineup;
    rank: number;
    totalAppearances: number;
    expanded: boolean;
    onToggle: () => void;
}) {
    const panelId = 'battlefield-variants-' + rank;
    return <article className={styles.listItem + (expanded ? ' ' + styles.isExpanded : '')}>
        <button
            type='button'
            className={styles.listRow}
            onClick={onToggle}
            aria-expanded={expanded}
            aria-controls={panelId}
        >
            <div className={styles.rankAndHeroes}>
                <span className={styles.rank + (rank <= 3 ? ' ' + styles.gold : '')}>{String(rank).padStart(2, '0')}</span>
                <Heroes heroes={lineup.heroes} />
            </div>
            <span className={styles.formation}>{lineup.formation}</span>
            <Metrics lineup={lineup} totalAppearances={totalAppearances} />
            <ChevronDown size={18} className={styles.expandIcon} aria-hidden='true' />
        </button>
        <div id={panelId} hidden={!expanded}>
            {expanded && <TacticVariants lineup={lineup} />}
        </div>
    </article>;
}

export default function BattlefieldContent({ seasons, report }: { seasons: string[]; report: BattlefieldReport }) {
    const router = useRouter();
    const [pending, startTransition] = useTransition();
    const [sort, setSort] = useState<SortOrder>('appearance');
    const [query, setQuery] = useState('');
    const [expanded, setExpanded] = useState<string | null>(null);
    const search = query.trim().toLowerCase();
    const lineups = report.lineups
        .filter(lineup => !search || lineup.heroes.some(hero => hero.name.toLowerCase().includes(search)) || lineup.formation.includes(search))
        .sort((a, b) => {
            if (sort === 'win') {
                const difference = (battlefieldWinRate(b) ?? -1) - (battlefieldWinRate(a) ?? -1);
                if (difference) return difference;
            }
            return b.appearances - a.appearances || a.id.localeCompare(b.id);
        });

    return <div className={styles.page}>
        <header className={styles.header}>
            <div>
                <div className={styles.kicker}><Swords size={15} aria-hidden='true' /> BATTLEFIELD REPORT</div>
                <h1>戰場環境<span>知彼知己，觀勢而行。</span></h1>
                <p>從每一場交鋒，看見當季主流陣容與配法。</p>
            </div>
            {seasons.length > 0 && <div className={styles.seasonControl}>
                <label htmlFor='battle-season'>統計賽季</label>
                <select
                    id='battle-season'
                    value={report.season}
                    disabled={pending}
                    onChange={event => {
                        const season = event.target.value;
                        startTransition(() => router.push('/battlefield?season=' + encodeURIComponent(season), { scroll: false }));
                    }}
                >
                    {seasons.map(season => <option value={season} key={season}>{season} 賽季</option>)}
                </select>
                <span>依資料中最新賽季顯示</span>
            </div>}
        </header>
        <div className={styles.sectionHeading}>
            <span className={styles.sectionLine} aria-hidden='true' />
            <h2>陣容觀測</h2>
            <span className={styles.subtle}>{report.lineups.length} 組陣容</span>
            {pending && <span className={styles.pending} role='status'><Loader2 size={13} className='animate-spin' />切換賽季中…</span>}
        </div>
        {report.totalAppearances > 0 && <>
            <div className={styles.toolbar}>
                <div className={styles.search}>
                    <Search size={16} aria-hidden='true' />
                    <input
                        aria-label='搜尋武將或陣型'
                        placeholder='搜尋武將或陣型…'
                        value={query}
                        onChange={event => setQuery(event.target.value)}
                    />
                    {query && <button type='button' onClick={() => setQuery('')} aria-label='清除搜尋'><X size={14} /></button>}
                </div>
                <label className={styles.sort}>
                    <ArrowDownWideNarrow size={15} aria-hidden='true' />
                    <select aria-label='陣容排序' value={sort} onChange={event => setSort(event.target.value as SortOrder)}>
                        <option value='appearance'>登場率由高到低</option>
                        <option value='win'>勝率由高到低</option>
                    </select>
                </label>
            </div>
            <div className={styles.resultsMeta}>
                <span role='status'>{search ? '符合搜尋 ' + lineups.length + ' 組 · 統計分母維持全賽季' : '僅顯示登場至少 10 次的陣容'}</span>
                <span>點選陣容，展開配法變體</span>
            </div>
        </>}
        <div aria-busy={pending} className={pending ? styles.pendingContent : undefined}>
            {lineups.length > 0 ? <div className={styles.rankedList}>
                <div className={styles.listHeading} aria-hidden='true'>
                    <span>排名 / 武將陣容</span><span>陣型</span><span>環境數據</span><span />
                </div>
                {lineups.map((lineup, index) => <LineupRow
                    key={lineup.id}
                    lineup={lineup}
                    rank={index + 1}
                    totalAppearances={report.totalAppearances}
                    expanded={expanded === lineup.id}
                    onToggle={() => setExpanded(current => current === lineup.id ? null : lineup.id)}
                />)}
            </div> : <div className={styles.empty}>
                <Search size={24} aria-hidden='true' />
                <h3>{search ? '沒有符合的陣容' : report.totalAppearances ? '尚無達顯示門檻的陣容' : '尚無戰場資料'}</h3>
                <p>{search ? '試試其他武將姓名或陣型，統計分母不受搜尋影響。' : report.totalAppearances ? '累積至少 10 次登場後，陣容將顯示於此。' : '戰報匯入後，即可查看各賽季的陣容表現。'}</p>
                {search && <button type='button' onClick={() => setQuery('')}>清除搜尋</button>}
            </div>}
        </div>
        <p className={styles.footnote}>
            <Info size={14} aria-hidden='true' />
            登場率包含平局；勝率排除平局。低於顯示門檻的陣容仍計入分母，登場率合計可能低於 100%。
        </p>
    </div>;
}
