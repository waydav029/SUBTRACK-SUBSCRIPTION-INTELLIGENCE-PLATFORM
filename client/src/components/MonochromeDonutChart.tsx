import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import type { CategoryBreakdownItem } from '@/types';
import { formatMoney } from '@/utils/format';

const MONOCHROME_SHADES = [
  '#171717',
  '#404040',
  '#666666',
  '#8C8C8C',
  '#B3B3B3',
  '#D4D4D4',
  '#EAEAEA',
];

interface MonochromeDonutChartProps {
  categories: CategoryBreakdownItem[];
  currency: string;
}

export function MonochromeDonutChart({ categories, currency }: MonochromeDonutChartProps) {
  const nonEmpty = categories.filter((c) => c.monthlyAmount > 0);

  if (nonEmpty.length === 0) {
    return (
      <div className="flex h-48 items-center justify-center text-xs text-[#A3A3A3]">
        No active category spending to display
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-12">
      <div className="h-44 sm:col-span-4">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={nonEmpty}
              dataKey="monthlyAmount"
              nameKey="category"
              cx="50%"
              cy="50%"
              innerRadius="54%"
              outerRadius="84%"
              paddingAngle={2}
              stroke="#FFFFFF"
              strokeWidth={1.5}
            >
              {nonEmpty.map((entry, idx) => (
                <Cell
                  key={entry.category}
                  fill={MONOCHROME_SHADES[idx % MONOCHROME_SHADES.length]}
                />
              ))}
            </Pie>
            <Tooltip
              formatter={(value: number) => [formatMoney(value, currency), 'Monthly']}
              contentStyle={{
                backgroundColor: '#FFFFFF',
                borderColor: '#EAEAEA',
                borderRadius: '8px',
                fontSize: '12px',
                color: '#171717',
                boxShadow: 'none',
              }}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>

      <div className="space-y-2.5 sm:col-span-8">
        {categories.map((item) => {
          const shade =
            item.monthlyAmount > 0
              ? MONOCHROME_SHADES[
                  nonEmpty.findIndex((x) => x.category === item.category) %
                    MONOCHROME_SHADES.length
                ]
              : '#F3F3F3';
          return (
            <div key={item.category} className="flex items-center justify-between gap-2 text-xs">
              <div className="flex min-w-0 items-center gap-2">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full border border-[#EAEAEA]"
                  style={{ backgroundColor: shade }}
                />
                <span className="truncate text-[#171717] dark:text-[#E5E5E5]">
                  {item.category}
                </span>
              </div>
              <div className="flex shrink-0 items-center gap-2 tabular-nums">
                <span className="font-medium text-[#171717] dark:text-white">
                  {formatMoney(item.monthlyAmount, currency)}
                </span>
                <span className="w-9 text-right text-[#737373]">{item.percentage}%</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
