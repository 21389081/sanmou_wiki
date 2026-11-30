'use client';

// THROWAWAY PROTOTYPE — compare ranked list, card grid and master/detail layouts.
import { useEffect, useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { ArrowDownWideNarrow, ArrowLeft, ArrowRight, ChevronDown, ChevronRight, Info, Search, Swords, X } from 'lucide-react';
import styles from './prototype.module.css';

type Hero = { id: string; name: string; tactics: string[] };
type Counts = { appearances: number; wins: number; losses: number };
type Variant = Counts & { id: string; heroes: Hero[] };
type Lineup = Counts & { id: string; heroes: Hero[]; formation: string; variants: Variant[] };
type Season = { season: string; battles: number; lineups: Lineup[] };
type Layout = 'A' | 'B' | 'C';
type Props = { seasons: Season[]; portraits: Record<string, string> };
const layouts: Layout[] = ['A', 'B', 'C'];
const layoutNames = { A: '排名列表', B: '陣容卡片', C: '雙欄戰報' };
const percent = (n: number, d: number) => d ? (n / d * 100).toFixed(1) + '%' : '—';
const winRate = (item: Counts) => item.wins + item.losses >= 10 ? percent(item.wins, item.wins + item.losses) : '樣本不足';
const rateValue = (item: Counts) => item.wins + item.losses >= 10 ? item.wins / (item.wins + item.losses) : -1;

function Portraits({ heroes, portraits, large = false }: { heroes: Hero[]; portraits: Props['portraits']; large?: boolean }) {
    return <div className={styles.heroes + (large ? ' ' + styles.largeHeroes : '')}>
        {heroes.map(hero => <div className={styles.hero} key={hero.id}>
            <div className={styles.portrait}>
                {portraits[hero.id] ? <Image src={portraits[hero.id]} alt={hero.name} fill sizes={large ? '80px' : '52px'} className={styles.portraitImage} /> : <span>{hero.name.slice(0, 1)}</span>}
            </div>
            <span>{hero.name}</span>
        </div>)}
    </div>;
}

function Metrics({ lineup, total }: { lineup: Lineup; total: number }) {
    return <div className={styles.metrics}>
        <div><span className={styles.metricLabel}>登場率</span><strong className={styles.gold}>{percent(lineup.appearances, total)}</strong><small>{lineup.appearances.toLocaleString()} 次登場</small></div>
        <div><span className={styles.metricLabel}>勝率</span><strong className={rateValue(lineup) >= .5 ? styles.positive : ''}>{winRate(lineup)}</strong><small>{lineup.wins} 勝 · {lineup.losses} 敗</small></div>
    </div>;
}

function Variants({ lineup, portraits }: { lineup: Lineup; portraits: Props['portraits'] }) {
    const visible = lineup.variants.filter(v => v.appearances >= 10);
    return <div className={styles.variantPanel}>
        <div className={styles.variantHeading}><div><span className={styles.eyebrow}>TACTIC VARIATIONS</span><h3>配法變體 <span>{visible.length}</span></h3></div><span className={styles.subtle}>依陣容內占比排序</span></div>
        {visible.length === 0 && <p className={styles.emptyVariants}>此陣容尚無登場至少10次的配法</p>}
        {visible.map((variant, index) => <div className={styles.variant} key={variant.id}>
            <div className={styles.variantTop}><span className={styles.variantName}>配法 {String(index + 1).padStart(2, '0')}</span><div><span>陣容內占比 <b className={styles.gold}>{percent(variant.appearances, lineup.appearances)}</b></span><span>勝率 <b>{winRate(variant)}</b></span><span className={styles.subtle}>{variant.appearances} 次登場</span></div></div>
            <div className={styles.tacticGrid}>{variant.heroes.map(hero => <div className={styles.tacticHero} key={hero.id}>
                <div className={styles.tacticHeroName}>{portraits[hero.id] && <Image src={portraits[hero.id]} alt='' width={28} height={28} />}<span>{hero.name}</span></div>
                <div className={styles.tactics}>{hero.tactics.map((tactic, i) => <span key={i} className={i === 0 ? styles.innate : ''}>{tactic}</span>)}</div>
            </div>)}</div>
        </div>)}
        <p className={styles.variantNote}>僅顯示登場至少10次的配法</p>
    </div>;
}

type ViewProps = { lineups: Lineup[]; total: number; portraits: Props['portraits']; expanded: string | null; toggle: (id: string) => void };
function VariantA({ lineups, total, portraits, expanded, toggle }: ViewProps) {
    return <div className={styles.rankedList}>
        <div className={styles.listHeading}><span>排名 / 武將陣容</span><span>陣型</span><span>環境數據</span><span /></div>
        {lineups.map((lineup, index) => <article className={styles.listItem + (expanded === lineup.id ? ' ' + styles.isExpanded : '')} key={lineup.id}>
            <button className={styles.listRow} onClick={() => toggle(lineup.id)} aria-expanded={expanded === lineup.id} aria-controls={'a-' + index}>
                <div className={styles.rankAndHeroes}><span className={styles.rank + (index < 3 ? ' ' + styles.gold : '')}>{String(index + 1).padStart(2, '0')}</span><Portraits heroes={lineup.heroes} portraits={portraits} /></div>
                <span className={styles.formation}>{lineup.formation}</span>
                <Metrics lineup={lineup} total={total} />
                <ChevronDown size={18} className={styles.expandIcon} />
            </button>
            {expanded === lineup.id && <div id={'a-' + index}><Variants lineup={lineup} portraits={portraits} /></div>}
        </article>)}
    </div>;
}

function VariantB({ lineups, total, portraits, expanded, toggle }: ViewProps) {
    return <div className={styles.cardGrid}>{lineups.map((lineup, index) => <article className={styles.lineupCard + (expanded === lineup.id ? ' ' + styles.expandedCard : '')} key={lineup.id}>
        <div className={styles.cardTop}><span className={styles.cardRank}>NO. {String(index + 1).padStart(2, '0')}</span><span className={styles.formation}>{lineup.formation}</span></div>
        <Portraits heroes={lineup.heroes} portraits={portraits} large />
        <Metrics lineup={lineup} total={total} />
        <button className={styles.cardExpand} aria-expanded={expanded === lineup.id} onClick={() => toggle(lineup.id)}>{expanded === lineup.id ? '收起配法' : '查看配法變體'}<ChevronDown size={16} /></button>
        {expanded === lineup.id && <Variants lineup={lineup} portraits={portraits} />}
    </article>)}</div>;
}

function VariantC({ lineups, total, portraits, expanded, toggle }: ViewProps) {
    const selected = lineups.find(l => l.id === expanded) ?? lineups[0];
    return <div className={styles.masterDetail}>
        <div className={styles.masterList}>{lineups.map((lineup, index) => <button onClick={() => toggle(lineup.id)} className={styles.masterRow + (selected?.id === lineup.id ? ' ' + styles.selectedRow : '')} key={lineup.id}>
            <div className={styles.masterRowTop}><span className={styles.gold}>{String(index + 1).padStart(2, '0')}</span><span>{lineup.formation}</span><ChevronRight size={15} /></div>
            <Portraits heroes={lineup.heroes} portraits={portraits} />
            <div className={styles.masterRowBottom}><span>登場率 <b>{percent(lineup.appearances, total)}</b></span><span>勝率 <b>{winRate(lineup)}</b></span></div>
        </button>)}</div>
        {selected && <article className={styles.detail}>
            <div className={styles.detailHeader}><span className={styles.eyebrow}>LINEUP INTELLIGENCE</span><h2>{selected.heroes.map(h => h.name).join(' · ')}</h2><span className={styles.formation}>{selected.formation}</span><Portraits heroes={selected.heroes} portraits={portraits} large /><Metrics lineup={selected} total={total} /></div>
            <Variants lineup={selected} portraits={portraits} />
        </article>}
    </div>;
}

function PrototypeSwitcher({ layout, onChange }: { layout: Layout; onChange: (v: Layout) => void }) {
    const cycle = (offset: number) => onChange(layouts[(layouts.indexOf(layout) + offset + 3) % 3]);
    useEffect(() => {
        const handleKey = (event: KeyboardEvent) => {
            if ((event.target as HTMLElement).closest('input,textarea,select,[contenteditable="true"]')) return;
            if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
                event.preventDefault();
                onChange(layouts[(layouts.indexOf(layout) + (event.key === 'ArrowRight' ? 1 : 2)) % 3]);
            }
        };
        window.addEventListener('keydown', handleKey);
        return () => window.removeEventListener('keydown', handleKey);
    }, [layout, onChange]);
    if (process.env.NODE_ENV === 'production') return null;
    return <nav className={styles.switcher} aria-label='樣板版型切換'>
        <button aria-label='上一個版型' onClick={() => cycle(-1)}><ArrowLeft size={17} /></button>
        <div><span>版型預覽 {layouts.indexOf(layout) + 1} / 3</span><strong>{layout} — {layoutNames[layout]}</strong></div>
        <button aria-label='下一個版型' onClick={() => cycle(1)}><ArrowRight size={17} /></button>
    </nav>;
}

export default function BattlefieldPrototype({ seasons, portraits }: Props) {
    const router = useRouter();
    const [layout, setLayout] = useState<Layout>('A');
    const [seasonKey, setSeasonKey] = useState(seasons[0].season);
    const [sort, setSort] = useState('appearance');
    const [query, setQuery] = useState('');
    const [expanded, setExpanded] = useState<string | null>(null);
    useEffect(() => {
        const readLayout = () => {
            const value = new URLSearchParams(window.location.search).get('variant');
            setLayout(value === 'B' || value === 'C' ? value : 'A');
        };
        readLayout();
        window.addEventListener('popstate', readLayout);
        return () => window.removeEventListener('popstate', readLayout);
    }, []);
    const changeLayout = (next: Layout) => {
        setLayout(next);
        router.replace('?variant=' + next, { scroll: false });
    };
    const season = seasons.find(s => s.season === seasonKey)!;
    const eligible = season.lineups.filter(l => l.appearances >= 10);
    const lineups = eligible.filter(l => !query || l.heroes.some(h => h.name.includes(query)) || l.formation.includes(query)).sort((a, b) =>
        sort === 'win' ? rateValue(b) - rateValue(a) || b.appearances - a.appearances : b.appearances - a.appearances || rateValue(b) - rateValue(a));
    const viewProps: ViewProps = { lineups, total: season.battles * 2, portraits, expanded, toggle: id => setExpanded(expanded === id ? null : id) };

    return <div className={styles.page}>
        <div className={styles.previewNotice}><span className={styles.liveDot} />設計樣板<span>使用 battles-v1.csv 的 S7 資料快照 · 尚未串接 battle_info</span></div>
        <header className={styles.header}>
            <div><div className={styles.kicker}><Swords size={15} /> BATTLEFIELD REPORT</div><h1>戰場環境<span>知彼知己，觀勢而行。</span></h1><p>從每一場交鋒，看見當季主流陣容與配法。</p></div>
            <div className={styles.seasonControl}><label htmlFor='battle-season'>統計賽季</label><select id='battle-season' value={seasonKey} onChange={event => {setSeasonKey(event.target.value); setExpanded(null);}}>{seasons.map(s => <option value={s.season} key={s.season}>{s.season} 賽季</option>)}</select><span>依資料中最新賽季顯示</span></div>
        </header>
        <div className={styles.sectionHeading}><div><span className={styles.sectionLine} /><h2>陣容觀測</h2><span className={styles.subtle}>{eligible.length} 組陣容</span></div></div>
        <div className={styles.toolbar}>
            <label className={styles.search}><Search size={16} /><input aria-label='搜尋武將或陣型' placeholder='搜尋武將或陣型…' value={query} onChange={e => setQuery(e.target.value)} />{query && <button onClick={() => setQuery('')} aria-label='清除搜尋'><X size={14} /></button>}</label>
            <label className={styles.sort}><ArrowDownWideNarrow size={15} /><select aria-label='陣容排序' value={sort} onChange={e => setSort(e.target.value)}><option value='appearance'>登場率由高到低</option><option value='win'>勝率由高到低</option></select></label>
        </div>
        <div className={styles.resultsMeta}><span>{query ? '符合搜尋 ' + lineups.length + ' 組 · 統計分母維持全賽季' : '僅顯示登場至少 10 次的陣容'}</span><span>{layout === 'C' ? '選取陣容查看配法' : '點選陣容，展開配法變體'}</span></div>
        {!lineups.length ? <div className={styles.empty}><Search size={24} /><h3>沒有符合的陣容</h3><p>試試其他武將姓名或陣型，統計分母不受搜尋影響。</p><button onClick={() => setQuery('')}>清除搜尋</button></div> :
            layout === 'B' ? <VariantB {...viewProps} /> : layout === 'C' ? <VariantC {...viewProps} /> : <VariantA {...viewProps} />}
        <p className={styles.footnote}><Info size={14} />登場率包含平局；勝率排除平局。低於顯示門檻的陣容仍計入分母，登場率合計可能低於 100%。</p>
        <PrototypeSwitcher layout={layout} onChange={changeLayout} />
    </div>;
}

