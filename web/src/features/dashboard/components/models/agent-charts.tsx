/*
Copyright (C) 2023-2026 QuantumNous

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU Affero General Public License as
published by the Free Software Foundation, either version 3 of the
License, or (at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
GNU Affero General Public License for more details.

You should have received a copy of the GNU Affero General Public License
along with this program. If not, see <https://www.gnu.org/licenses/>.

For commercial licensing, please contact support@quantumnous.com
*/
import { useQuery } from '@tanstack/react-query'
import { VChart } from '@visactor/react-vchart'
import { Loader2, Store } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { IconBadge } from '@/components/ui/icon-badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useTheme } from '@/context/theme-provider'
import { getAgentQuotaData } from '@/features/dashboard/api'
import { CalendarMonthRange } from '@/features/dashboard/components/calendar-month-range'
import {
  TIME_GRANULARITY_OPTIONS,
  TIME_RANGE_PRESETS,
} from '@/features/dashboard/constants'
import {
  getDefaultDays,
  processUserChartData,
  saveGranularity,
} from '@/features/dashboard/lib'
import type {
  AgentChartsFilters,
  ProcessedUserChartData,
  QuotaDataItem,
} from '@/features/dashboard/types'
import { requireServerSuccess } from '@/lib/server-error-message'
import {
  getCalendarMonthRange,
  getRollingDateRange,
  type CalendarMonth,
  type TimeGranularity,
} from '@/lib/time'
import { VCHART_OPTION } from '@/lib/vchart'

let themeManagerPromise: Promise<
  (typeof import('@visactor/vchart'))['ThemeManager']
> | null = null

const AGENT_CHARTS: {
  value: string
  labelKey: string
  specKey: keyof ProcessedUserChartData
}[] = [
  {
    value: 'rank',
    labelKey: 'Agent Consumption Ranking',
    specKey: 'spec_user_rank',
  },
  {
    value: 'trend',
    labelKey: 'Agent Consumption Trend',
    specKey: 'spec_user_trend',
  },
]

const TOP_AGENT_LIMIT_OPTIONS = [5, 10, 20, 50]

interface AgentChartsProps {
  filters: AgentChartsFilters
  onFiltersChange: (filters: AgentChartsFilters) => void
}

export function AgentCharts(props: AgentChartsProps) {
  const { t } = useTranslation()
  const { resolvedTheme } = useTheme()
  const [themeReady, setThemeReady] = useState(false)
  const themeManagerRef = useRef<
    (typeof import('@visactor/vchart'))['ThemeManager'] | null
  >(null)

  const timeGranularity = props.filters.timeGranularity
  const selectedRange = props.filters.selectedRange
  const topAgentLimit = props.filters.topAgentLimit
  const onFiltersChange = props.onFiltersChange

  const calendarMonth = props.filters.calendarMonth
  const timeRange = useMemo(() => {
    const { start, end } = calendarMonth
      ? getCalendarMonthRange(calendarMonth)
      : getRollingDateRange(selectedRange)
    return {
      start_timestamp: Math.floor(start.getTime() / 1000),
      end_timestamp: Math.floor(end.getTime() / 1000),
    }
  }, [calendarMonth, selectedRange])

  const handleRangeChange = useCallback(
    (days: number) => {
      onFiltersChange({
        ...props.filters,
        selectedRange: days,
        calendarMonth: null,
      })
    },
    [onFiltersChange, props.filters]
  )

  const handleCalendarMonth = useCallback(
    (month: CalendarMonth) => {
      onFiltersChange({
        ...props.filters,
        calendarMonth: month,
        timeGranularity: 'day',
      })
    },
    [onFiltersChange, props.filters]
  )

  const handleGranularityChange = useCallback(
    (g: TimeGranularity) => {
      saveGranularity(g)
      onFiltersChange({
        ...props.filters,
        timeGranularity: g,
        selectedRange: getDefaultDays(g),
        calendarMonth: null,
      })
    },
    [onFiltersChange, props.filters]
  )

  const handleTopAgentLimitChange = useCallback(
    (limit: number) => {
      onFiltersChange({ ...props.filters, topAgentLimit: limit })
    },
    [onFiltersChange, props.filters]
  )

  useEffect(() => {
    const updateTheme = async () => {
      setThemeReady(false)
      if (!themeManagerPromise) {
        themeManagerPromise = import('@visactor/vchart').then(
          (m) => m.ThemeManager
        )
      }
      const ThemeManager = await themeManagerPromise
      themeManagerRef.current = ThemeManager
      ThemeManager.setCurrentTheme(resolvedTheme === 'dark' ? 'dark' : 'light')
      setThemeReady(true)
    }
    void updateTheme()
  }, [resolvedTheme])

  const { data: agentData, isLoading } = useQuery({
    queryKey: ['dashboard', 'agent-quota', timeRange],
    queryFn: async () =>
      requireServerSuccess(await getAgentQuotaData(timeRange)),
    select: (res) => (res.success ? res.data : []),
    staleTime: 60_000,
  })

  const chartSource = useMemo<QuotaDataItem[]>(
    () =>
      (agentData ?? []).map((item) => ({
        username: item.agent_name || `Agent #${item.agent_id}`,
        created_at: item.created_at,
        count: item.count,
        quota: item.quota,
        token_used: item.token_used,
      })),
    [agentData]
  )

  const chartData = useMemo(
    () =>
      processUserChartData(
        isLoading ? [] : chartSource,
        timeGranularity,
        t,
        topAgentLimit,
        {
          rankTitle: 'Agent Consumption Ranking',
          trendTitle: 'Agent Consumption Trend',
        }
      ),
    [chartSource, isLoading, timeGranularity, t, topAgentLimit]
  )

  return (
    <div className='space-y-3'>
      <div className='flex items-center gap-1.5 overflow-x-auto pb-1 sm:gap-2'>
        <Tabs
          value={calendarMonth ? 'month' : String(selectedRange)}
          onValueChange={(value) => {
            const days = Number(value)
            if (!Number.isFinite(days)) return
            handleRangeChange(days)
          }}
          className='shrink-0'
        >
          <TabsList>
            {TIME_RANGE_PRESETS.map((preset) => (
              <TabsTrigger
                key={preset.days}
                value={String(preset.days)}
                className='px-2.5 text-xs'
              >
                {t(preset.label)}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>

        <CalendarMonthRange
          selected={calendarMonth}
          onSelect={handleCalendarMonth}
          className='shrink-0 flex-nowrap'
        />

        <Tabs
          value={timeGranularity}
          onValueChange={(value) =>
            handleGranularityChange(value as TimeGranularity)
          }
          className='shrink-0'
        >
          <TabsList>
            {TIME_GRANULARITY_OPTIONS.map((opt) => (
              <TabsTrigger
                key={opt.value}
                value={opt.value}
                className='px-2.5 text-xs'
              >
                {t(opt.label)}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>

        <Tabs
          value={String(topAgentLimit)}
          onValueChange={(value) => handleTopAgentLimitChange(Number(value))}
          className='shrink-0'
        >
          <TabsList>
            <span className='text-muted-foreground px-2 text-xs font-medium whitespace-nowrap'>
              {t('Top Agents')}
            </span>
            {TOP_AGENT_LIMIT_OPTIONS.map((limit) => (
              <TabsTrigger
                key={limit}
                value={String(limit)}
                className='px-2.5 text-xs'
              >
                {t('Top {{count}}', { count: limit })}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>

        {isLoading && (
          <Loader2 className='text-muted-foreground size-4 animate-spin' />
        )}
      </div>

      <div className='grid gap-3'>
        {AGENT_CHARTS.map((chart) => {
          const spec = chartData[chart.specKey]

          return (
            <div
              key={chart.value}
              className='overflow-hidden rounded-lg border'
            >
              <div className='flex w-full items-center gap-2 border-b px-3 py-2 sm:px-5 sm:py-3'>
                <IconBadge tone='info' size='sm'>
                  <Store />
                </IconBadge>
                <div className='min-w-0'>
                  <div className='text-sm font-semibold'>
                    {t(chart.labelKey)}
                  </div>
                  <div className='text-muted-foreground text-xs'>
                    {t('Usage under each agent channel pool')}
                  </div>
                </div>
              </div>

              <div className='h-[300px] p-1.5 sm:h-96 sm:p-2'>
                {isLoading ? (
                  <Skeleton className='h-full w-full' />
                ) : (
                  themeReady &&
                  spec && (
                    <VChart
                      key={`agent-${chart.value}-${topAgentLimit}-${resolvedTheme}`}
                      spec={{
                        ...spec,
                        theme: resolvedTheme === 'dark' ? 'dark' : 'light',
                        background: 'transparent',
                      }}
                      option={VCHART_OPTION}
                    />
                  )
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
