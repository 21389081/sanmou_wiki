alter table public.teams_info
    add column notes text null;

comment on column public.teams_info.notes is '陣容備註；空值不在配將助手顯示';

alter table public.teams_info
    add constraint teams_info_notes_length_check
    check (notes is null or char_length(notes) <= 1000);

create or replace function public.admin_create_team(
    p_team_name text,
    p_tier text,
    p_formation text,
    p_season text,
    p_members jsonb,
    p_notes text
)
returns bigint
language plpgsql
security invoker
set search_path = ''
as $$
declare
    new_team_id bigint;
    normalized_notes text;
begin
    normalized_notes := nullif(btrim(p_notes), '');

    if char_length(normalized_notes) > 1000 then
        raise exception 'notes too long';
    end if;

    new_team_id := public.admin_create_team(
        p_team_name,
        p_tier,
        p_formation,
        p_season,
        p_members
    );

    update public.teams_info
    set notes = normalized_notes
    where team_id = new_team_id;

    return new_team_id;
end;
$$;

revoke execute on function public.admin_create_team(text, text, text, text, jsonb, text)
    from public, anon, authenticated;
grant execute on function public.admin_create_team(text, text, text, text, jsonb, text)
    to service_role;

notify pgrst, 'reload schema';
