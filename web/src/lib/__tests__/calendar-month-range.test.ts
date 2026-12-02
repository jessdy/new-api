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
import { describe, expect, test } from 'vitest'

import {
  detectCalendarMonth,
  getCalendarMonthRange,
  listRecentCalendarMonths,
} from '@/lib/time'

describe('calendar month ranges', () => {
  const now = new Date(2026, 11, 3, 6, 15, 0, 0)

  test('the current month starts at midnight on the 1st and ends now', () => {
    expect(getCalendarMonthRange({ year: 2026, month: 11 }, now)).toEqual({
      start: new Date(2026, 11, 1, 0, 0, 0, 0),
      end: now,
    })
  })

  test('a finished month covers the whole month, including a leap day', () => {
    expect(getCalendarMonthRange({ year: 2024, month: 1 }, now)).toEqual({
      start: new Date(2024, 1, 1, 0, 0, 0, 0),
      end: new Date(2024, 1, 29, 23, 59, 59, 999),
    })
  })

  test('detects a full month and the current partial month', () => {
    const november = getCalendarMonthRange({ year: 2026, month: 10 }, now)
    expect(detectCalendarMonth(november.start, november.end, now)).toEqual({
      year: 2026,
      month: 10,
    })
    const december = getCalendarMonthRange({ year: 2026, month: 11 }, now)
    expect(detectCalendarMonth(december.start, december.end, now)).toEqual({
      year: 2026,
      month: 11,
    })
    expect(
      detectCalendarMonth(new Date(2026, 11, 2), december.end, now)
    ).toBeNull()
  })

  test('lists recent months with the current month first', () => {
    expect(listRecentCalendarMonths(3, new Date(2026, 0, 15))).toEqual([
      { year: 2026, month: 0 },
      { year: 2025, month: 11 },
      { year: 2025, month: 10 },
    ])
  })
})
