'use client';

import Image from 'next/image';
import { motion } from 'motion/react';
import type { Team } from '@/lib/api/types';

interface TeamCardProps {
    team: Team;
}

function GeneralCard({ member }: { member: Team['members'][0] }) {
    return (
        <div className='p-3 bg-white/5 rounded-lg space-y-2'>
            <div className='relative w-14 h-14 rounded overflow-hidden bg-white/10 mx-auto mt-2'>
                {member.general_img && (
                    <Image
                        src={member.general_img}
                        alt={member.general_name}
                        fill
                        sizes='56px'
                        className='object-cover'
                        loading='lazy'
                    />
                )}
            </div>
            <div className='font-medium text-center'>{member.general_name}</div>
            <div className='text-center space-y-0.5'>
                <div className='text-xs sm:text-base'>{member.skill_1 || '-'}</div>
                <div className='text-xs sm:text-base'>{member.skill_2 || '-'}</div>
            </div>
            <div className='border-t border-white/10' />
            <DetailRow label='兵種' value={member.soldier_type} />
            <DetailRow label='專精' value={member.soldier_skills} />
            <DetailRow label='兵書一' value={member.book_1} />
            <DetailRow label='兵書二' value={member.book_2} />
            <DetailRow label='兵書三' value={member.book_3} />
            <DetailRow label='裝備屬性' value={member.equip_point} />
            <DetailRow label='加點' value={member.plus_points} />
            <DetailRow label='技能一備選' value={member.skill_1_alt} />
            <DetailRow label='技能二備選' value={member.skill_2_alt} />
        </div>
    );
}

function DetailRow({ label, value }: { label: string; value: string }) {
    if (!value) return null;
    return (
        <div className='sm:flex sm:justify-between text-xs sm:text-sm'>
            <span className='text-foreground-muted flex-shrink-0 sm:block hidden'>{label}</span>
            <div className='space-y-0.5 sm:space-y-0'>
                <div className='sm:hidden text-foreground-muted text-xs'>{label}</div>
                <span className='whitespace-pre-wrap sm:block'>{value}</span>
            </div>
        </div>
    );
}

export default function TeamCard({ team }: TeamCardProps) {
    return (
        <motion.div
            layout
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className='bg-surface rounded-xl overflow-hidden border border-white/10 hover:border-accent-gold/40 transition-colors'
        >
            <div className='p-4 border-b border-white/10'>
                <div className='text-center mb-2'>
                    <h3 className='text-xl font-serif'>{team.team_name}</h3>
                </div>
                <div className='text-center text-lg text-foreground-muted'>
                    <span>{team.formation || '-'}</span>
                </div>
            </div>

            <div className='p-4'>
                <div className='grid grid-cols-3 gap-3'>
                    {team.members.map((member) => (
                        <GeneralCard key={member.members_id} member={member} />
                    ))}
                </div>
                {team.notes?.trim() && (
                    <div className='mt-4 border-t border-white/10 pt-4'>
                        <div className='rounded-lg border border-accent-gold/15 bg-accent-gold/[0.04] px-3.5 py-3'>
                            <div className='mb-1.5 text-xs tracking-[0.16em] text-accent-gold/70'>備註</div>
                            <p className='whitespace-pre-wrap text-sm leading-6 text-foreground-muted'>
                                {team.notes.trim()}
                            </p>
                        </div>
                    </div>
                )}
            </div>
        </motion.div>
    );
}
