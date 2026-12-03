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
import { render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'

import * as agentApi from '@/features/agent/api'
import { AgentModelsPanel } from '@/features/agent/components/agent-models-panel'
import { agentLandingSection } from '@/features/agent/section-registry'
import { ROLE } from '@/lib/roles'
import { useAuthStore } from '@/stores/auth-store'

afterEach(() => {
  vi.restoreAllMocks()
  useAuthStore.getState().auth.reset()
})

function renderPanel() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return render(
    <QueryClientProvider client={client}>
      <AgentModelsPanel />
    </QueryClientProvider>
  )
}

it('opens the agent console on models and hides the channel column', async () => {
  expect(agentLandingSection(true)).toBe('models')
  expect(agentLandingSection(false)).toBe('channels')
  useAuthStore.getState().auth.setUser({
    id: 5,
    username: 'reseller',
    role: ROLE.AGENT,
  })
  vi.spyOn(agentApi, 'listAgentModels').mockResolvedValue([
    {
      model_name: 'gpt-4.1',
      channel_names: ['secret-channel'],
      discount_ratio: 1,
      cost_version: 'v1',
      has_cost_override: false,
    },
  ])

  renderPanel()

  expect(await screen.findByText('gpt-4.1')).toBeInTheDocument()
  expect(screen.queryByText('Channels')).not.toBeInTheDocument()
  expect(screen.queryByText('secret-channel')).not.toBeInTheDocument()
})

it('shows the channel column when an administrator opens the agent models page', async () => {
  useAuthStore.getState().auth.setUser({
    id: 1,
    username: 'root',
    role: ROLE.ADMIN,
  })
  vi.spyOn(agentApi, 'listAgentModels').mockResolvedValue([
    {
      model_name: 'gpt-4.1',
      channel_names: ['public-channel'],
      discount_ratio: 1,
      cost_version: 'v1',
      has_cost_override: false,
    },
  ])

  renderPanel()

  expect(await screen.findByText('Channels')).toBeInTheDocument()
  expect(screen.getByText('public-channel')).toBeInTheDocument()
})
