"use server";

import { createClient } from '@/lib/supabase/server';
import { getTeams } from '@/lib/api/teams';
import { getTeamTierOptions } from '@/lib/team-tier';
import type { Team, TeamFilters } from '@/lib/api/types';

export async function fetchFilterOptions() {
    const supabase = await createClient();
    const { data: teams, error } = await supabase.from('teams_info').select('tier, season');

    if (error) {
        throw new Error(error.message);
    }

    const tiers = getTeamTierOptions((teams || []).map((t) => t.tier));
    const uniqueSeasons = Array.from(new Set((teams || []).map((t) => t.season).filter(Boolean)));

    return {
        tiers,
        seasons: uniqueSeasons.sort(),
    };
}

export async function fetchFilteredTeams(filters?: TeamFilters): Promise<Team[]> {
    return await getTeams(filters);
}
