import React from 'react';

type Tone = 'orange' | 'gold' | 'green' | 'red' | 'blue' | 'gray';

const TONE_CLASSES: Record<Tone, string> = {
  orange: 'bg-[#FEF0EB] text-[#D94A17] border-[#F15A24]/30',
  gold: 'bg-[#FFF9E6] text-[#9A6700] border-[#FBBD00]/40',
  green: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  red: 'bg-red-50 text-red-700 border-red-200',
  blue: 'bg-blue-50 text-blue-700 border-blue-200',
  gray: 'bg-gray-100 text-[#4D4D4D] border-[#E6E6E6]',
};

export const StatusBadge: React.FC<{
  label: string;
  tone?: Tone;
  className?: string;
}> = ({ label, tone = 'gray', className = '' }) => (
  <span
    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${TONE_CLASSES[tone]} ${className}`}
  >
    {label}
  </span>
);
