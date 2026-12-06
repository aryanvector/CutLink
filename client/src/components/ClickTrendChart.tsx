import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { ClickTrendPoint } from '../types/api';

interface ClickTrendChartProps {
  data: ClickTrendPoint[];
  height?: number;
}

export function ClickTrendChart({ data, height = 260 }: ClickTrendChartProps) {
  if (data.length === 0) {
    return (
      <div
        className="flex items-center justify-center rounded-lg border border-dashed border-[#292D3B] bg-[#0E1018] text-sm text-[#9298A8]"
        style={{ height }}
      >
        No click activity recorded in this period.
      </div>
    );
  }

  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
          <defs>
            <linearGradient id="cutlinkClicksGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#2F6BFF" stopOpacity={0.28} />
              <stop offset="95%" stopColor="#2F6BFF" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#292D3B" vertical={false} />
          <XAxis
            dataKey="date"
            tick={{ fontSize: 12, fill: '#9298A8' }}
            tickLine={false}
            axisLine={{ stroke: '#292D3B' }}
          />
          <YAxis
            allowDecimals={false}
            tick={{ fontSize: 12, fill: '#9298A8' }}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: '#191C27',
              border: '1px solid #292D3B',
              borderRadius: '0.5rem',
              fontSize: '0.75rem',
              color: '#F5F6FA',
            }}
            labelStyle={{ color: '#9298A8' }}
            itemStyle={{ color: '#F5F6FA' }}
          />
          <Area
            type="monotone"
            dataKey="clicks"
            stroke="#2F6BFF"
            strokeWidth={2}
            fill="url(#cutlinkClicksGradient)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
