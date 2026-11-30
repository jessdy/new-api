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
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { ROLE } from '@/lib/roles'
import { useAuthStore } from '@/stores/auth-store'

import { ImportLogsDialog } from '../dialogs/import-logs-dialog'
import { UsageLogsProvider } from '../usage-logs-provider'

const previewLogImport = vi.fn()
const importLogs = vi.fn()
const downloadLogImportTemplate = vi.fn()

vi.mock('../../api', async () => {
  const actual = await vi.importActual<typeof import('../../api')>('../../api')
  return {
    ...actual,
    previewLogImport: (...args: unknown[]) => previewLogImport(...args),
    importLogs: (...args: unknown[]) => importLogs(...args),
    downloadLogImportTemplate: (...args: unknown[]) =>
      downloadLogImportTemplate(...args),
  }
})

afterEach(() => {
  cleanup()
  useAuthStore.getState().auth.reset()
})

function renderImport(role: number) {
  useAuthStore.setState((state) => ({
    auth: {
      ...state.auth,
      user: { id: 7, username: 'alice', role },
      accessToken: 'test-token',
      accessExpiresAt: Math.floor(Date.now() / 1000) + 3600,
    },
  }))
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity } },
  })
  const root = createRootRoute()
  const auth = createRoute({ getParentRoute: () => root, id: '_authenticated' })
  const logs = createRoute({
    getParentRoute: () => auth,
    path: '/usage-logs/$section',
    component: () => (
      <UsageLogsProvider>
        <ImportLogsDialog />
      </UsageLogsProvider>
    ),
    validateSearch: (search: Record<string, unknown>) => search,
  })
  const router = createRouter({
    routeTree: root.addChildren([auth.addChildren([logs])]),
    history: createMemoryHistory({
      initialEntries: ['/usage-logs/common'],
    }),
  })
  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  )
}

describe('ImportLogsDialog', () => {
  beforeEach(() => {
    previewLogImport.mockReset()
    importLogs.mockReset()
    downloadLogImportTemplate.mockReset()
  })

  it('hides Import from non-admin views', () => {
    renderImport(ROLE.USER)
    expect(screen.queryByRole('button', { name: 'Import' })).toBeNull()
  })

  it('previews and imports a selected CSV for administrators', async () => {
    const user = userEvent.setup()
    previewLogImport.mockResolvedValue({
      success: true,
      data: {
        total: 1,
        valid: 1,
        invalid: 0,
        duplicate: 0,
        errors: [],
      },
    })
    importLogs.mockResolvedValue({
      success: true,
      data: {
        imported: 1,
        skipped_duplicate: 0,
        failed: 0,
        errors: [],
      },
    })
    renderImport(ROLE.ADMIN)

    await user.click(await screen.findByRole('button', { name: 'Import' }))
    expect(await screen.findByText('Import logs')).toBeVisible()

    const fileInput = document.querySelector(
      'input[type="file"]'
    ) as HTMLInputElement
    const file = new File(['external_id\nreq_1'], 'import.csv', {
      type: 'text/csv',
    })
    await user.upload(fileInput, file)
    expect(screen.getByText('Selected file: import.csv')).toBeVisible()

    await user.click(screen.getByRole('button', { name: 'Preview' }))
    await waitFor(() =>
      expect(screen.getByText(/Preview: 1 rows, 1 ready/)).toBeVisible()
    )
    expect(previewLogImport).toHaveBeenCalledOnce()

    const importButtons = screen.getAllByRole('button', { name: 'Import' })
    const footerImport = importButtons.at(-1)
    expect(footerImport).toBeDefined()
    await user.click(footerImport as HTMLElement)
    await waitFor(() =>
      expect(
        screen.getByText(/Result: 1 imported, 0 skipped duplicates, 0 failed/)
      ).toBeVisible()
    )
    expect(importLogs).toHaveBeenCalledOnce()
  })
})
