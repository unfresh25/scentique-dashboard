"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { MoreHorizontal } from "lucide-react"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  ComposedChart,
  Area,
  Line,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  TooltipProps
} from "recharts"

export interface SalesDataItem {
  label: string
  value: number
  highlight?: boolean
  day?: string
  date?: string
}

interface SalesChartProps {
  salesData: SalesDataItem[]
  salesDataPrevious?: SalesDataItem[]
}

interface CustomTooltipProps {
  active?: boolean
  payload?: Array<{
    color: string
    name: string
    value: number
  }>
  label?: string
}

function CustomTooltip({ active, payload, label }: CustomTooltipProps) {
  if (!active || !payload || !payload.length || !label) return null

  return (
    <div className="rounded-lg border bg-white p-3 shadow-lg">
      <p className="text-sm font-medium text-gray-900 mb-2">
        {new Date(label).toLocaleDateString("es-ES", {
          weekday: "long",
          year: "numeric",
          month: "long",
          day: "numeric",
        })}
      </p>
      {payload.map((entry, index) => (
        <div key={`tooltip-${index}`} className="flex items-center mb-1">
          <div 
            className="w-3 h-3 rounded-full mr-2" 
            style={{ 
              backgroundColor: entry.color,
            }} 
          />
          <p className="text-sm">
            <span className="font-medium">{entry.name}:</span>{' '}
            <span className="font-semibold text-gray-900">
              ${entry.value?.toLocaleString("es-CO")}
            </span>
          </p>
        </div>
      ))}
    </div>
  )
}

export function SalesChart({ salesData, salesDataPrevious }: SalesChartProps) {
  const getDayOfMonth = (dateString: string) => {
    const date = new Date(dateString);
    return date.getDate();
  };

  const previousDataByDay = new Map();
  salesDataPrevious?.forEach(item => {
    const dateKey = item.day || item.date || item.label;
    if (dateKey) {
      const dayOfMonth = getDayOfMonth(dateKey);
      previousDataByDay.set(dayOfMonth, item.value);
    }
  });

  const mergedData = salesData.map(item => {
    const dateKey = item.day || item.date || item.label;
    const dayOfMonth = getDayOfMonth(dateKey);
    const previousValue = previousDataByDay.get(dayOfMonth) || 0;
    
    return {
      date: dateKey,
      value: item.value,
      previousValue: previousValue,
      dayOfMonth: dayOfMonth,
      label: new Date(dateKey).toLocaleDateString('es-ES', {
        day: '2-digit',
        month: 'short',
      })
    };
  });

  const maxValue = Math.max(
    ...mergedData.map(d => Math.max(d.value || 0, d.previousValue || 0))
  );

  return (
    <Card className="lg:col-span-2 border-gray-200 bg-white">
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle className="text-lg font-semibold text-gray-900">
            Ventas Totales
          </CardTitle>
        </div>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={300}>
          <ComposedChart 
            data={mergedData}
            margin={{ top: 10, right: 30, left: 0, bottom: 0 }}
          >
            <defs>
              <linearGradient id="fillCurrent" x1="0" y1="0" x2="0" y2="1">
              <stop
                  offset="5%"
                  stopColor="#4D0A18"
                  stopOpacity={0.8}
                />
                <stop
                  offset="95%"
                  stopColor="#4D0A18"
                  stopOpacity={0.1}
                />
              </linearGradient>
              <linearGradient id="fillPrevious" x1="0" y1="0" x2="0" y2="1">
                <stop
                  offset="5%"
                  stopColor="#D98A9A"
                  stopOpacity={0.8}
                />
                <stop
                  offset="95%"
                  stopColor="#D98A9A"
                  stopOpacity={0.1}
                />
              </linearGradient>
            </defs>
            <CartesianGrid 
              strokeDasharray="1 1" 
              stroke="#f1f5f9" 
              vertical={false} 
            />
            <XAxis
              dataKey="date"
              tickFormatter={(date) => {
                try {
                  const dateObj = new Date(date);
                  if (isNaN(dateObj.getTime())) {
                    return date;
                  }
                  return dateObj.toLocaleDateString("es-ES", {
                    day: "numeric",
                    month: "short",
                  });
                } catch (e) {
                  console.error('Error formatting date:', date, e);
                  return date;
                }
              }}
              tickLine={false}
              axisLine={false}
              tickMargin={12}
              tick={{ fontSize: 12, fill: '#6b7280' }}
            />
            <YAxis
              tickFormatter={(value) => {
                if (value >= 1000000) return `$${(value / 1000000).toFixed(1)}M`;
                if (value >= 1000) return `$${(value / 1000).toFixed(0)}K`;
                return `$${value}`;
              }}
              tickLine={false}
              axisLine={false}
              tick={{ fontSize: 12, fill: '#6b7280' }}
              domain={[0, maxValue * 1.1]}
            />
            <Tooltip content={<CustomTooltip />} />
            <Area
              type="monotone"
              dataKey="previousValue"
              name="Ventas período anterior"
              fill="url(#fillPrevious)"
              stroke="#D98A9A" 
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 4, fill: "#D98A9A", stroke: "#fff", strokeWidth: 2 }}
              connectNulls={false}
            />
            <Area
              type="monotone"  
              dataKey="value"
              name="Ventas actuales"
              fill="url(#fillCurrent)"
              stroke="#4D0A18"
              strokeWidth={2.5}
              dot={false}
              activeDot={{ r: 5, fill: "#4D0A18", stroke: "#fff", strokeWidth: 2 }}
              connectNulls={false}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  )
}