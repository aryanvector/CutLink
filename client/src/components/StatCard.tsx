import type { LucideIcon } from 'lucide-react';

interface StatCardProps {
  label: string;
  value: string | number;
  subtext?: string;
  icon: LucideIcon;
  accent?: 'blue' | 'orange';
}

export function StatCard({
  label,
  value,
  subtext,
  icon: Icon,
  accent = 'blue',
}: StatCardProps) {
  const iconStyle =
    accent === 'orange'
      ? 'bg-[#FF7A1A]/12 text-[#FF7A1A] border-[#FF7A1A]/20'
      : 'bg-[#2F6BFF]/12 text-[#2F6BFF] border-[#2F6BFF]/20';

  const cardBorder =
    accent === 'orange' ? 'border-[#FF7A1A]/35' : 'border-[#292D3B]';

  return (
    <div className={`rounded-xl border ${cardBorder} bg-[#12141D] p-5`}>
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-[#9298A8]">{label}</p>
        <span className={`flex h-9 w-9 items-center justify-center rounded-lg border ${iconStyle}`}>
          <Icon className="h-4 w-4" />
        </span>
      </div>
      <p className="mt-3 text-2xl font-semibold tracking-tight text-[#F5F6FA]">{value}</p>
      {subtext && <p className="mt-1 text-xs text-[#9298A8]">{subtext}</p>}
    </div>
  );
}
