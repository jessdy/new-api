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
import { useTranslation } from 'react-i18next'

import { SectionPageLayout } from '@/components/layout'

import { adminListAgents } from '../agent/api'
import { AgentsAdminTable } from './components/agents-admin-table'

export function AgentsAdmin() {
  const { t } = useTranslation()
  const agentsQuery = useQuery({
    queryKey: ['admin', 'agents'],
    queryFn: () => adminListAgents(1, 50),
  })

  return (
    <SectionPageLayout>
      <SectionPageLayout.Title>{t('Agents')}</SectionPageLayout.Title>
      <SectionPageLayout.Content>
        <div className='space-y-6'>
          <div className='text-muted-foreground text-sm'>
            {t(
              'Approve resellers, set credit limits, and settle platform bills.'
            )}{' '}
            {t(
              'Tip: you can also make a user an agent from Users → row menu → Make Agent.'
            )}
          </div>

          <AgentsAdminTable
            agents={agentsQuery.data?.items ?? []}
            loading={agentsQuery.isLoading}
            error={agentsQuery.isError}
            onRetry={() => {
              void agentsQuery.refetch()
            }}
            onChanged={() => {
              void agentsQuery.refetch()
            }}
          />
        </div>
      </SectionPageLayout.Content>
    </SectionPageLayout>
  )
}
