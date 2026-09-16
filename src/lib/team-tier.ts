export const OTHER_TEAM_TIER = '其他陣容';

export function normalizeTeamTier(tier: string | null | undefined): string {
    return tier?.trim().toUpperCase() || OTHER_TEAM_TIER;
}

export function isValidTeamTier(tier: string): boolean {
    const value = tier.trim();
    return value === OTHER_TEAM_TIER || /^T\d+(?:\.\d+)?$/i.test(value);
}

export function parseTierOrder(tier: string): number {
    const match = tier.match(/^T(\d+(\.\d+)?)$/);
    return match ? Number(match[1]) : Number.MAX_VALUE;
}

export function getTeamTierOptions(tiers: (string | null | undefined)[]): string[] {
    return Array.from(new Set([...tiers.map(normalizeTeamTier), OTHER_TEAM_TIER]))
        .sort((a, b) => parseTierOrder(a) - parseTierOrder(b));
}
