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
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'
import { RECENT_CALENDAR_MONTH_COUNT } from '@/features/dashboard/constants'
import { toIntlLocale } from '@/i18n/languages'
import {
  calendarMonthKey,
  listRecentCalendarMonths,
  type CalendarMonth,
} from '@/lib/time'
import { cn } from '@/lib/utils'

function formatCalendarMonth(month: CalendarMonth, locale?: string): string {
  return new Intl.DateTimeFormat(locale, {
    year: 'numeric',
    month: 'short',
  }).format(new Date(month.year, month.month, 1))
}

export function CalendarMonthRange(props: {
  selected?: CalendarMonth | null
  onSelect: (month: CalendarMonth) => void
  className?: string
}) {
  const { i18n } = useTranslation()
  const locale = toIntlLocale(i18n.resolvedLanguage || i18n.language)
  const months = listRecentCalendarMonths(RECENT_CALENDAR_MONTH_COUNT)

  return (
    <div className={cn('flex flex-wrap gap-2', props.className)}>
      {months.map((month) => {
        const selected =
          props.selected != null &&
          calendarMonthKey(props.selected) === calendarMonthKey(month)
        return (
          <Button
            key={calendarMonthKey(month)}
            type='button'
            size='sm'
            variant={selected ? 'default' : 'outline'}
            onClick={() => props.onSelect(month)}
            className={cn(selected && 'ring-ring ring-2 ring-offset-2')}
          >
            {formatCalendarMonth(month, locale)}
          </Button>
        )
      })}
    </div>
  )
}
