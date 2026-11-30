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
import { useQueryClient } from '@tanstack/react-query'
import { Download, Loader2, Upload } from 'lucide-react'
import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'

import { Dialog } from '@/components/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { handleServerError } from '@/lib/handle-server-error'
import { requireServerSuccess } from '@/lib/server-error-message'

import {
  downloadLogImportTemplate,
  importLogs,
  previewLogImport,
  type LogImportPreviewResult,
  type LogImportResult,
  type LogImportRowError,
} from '../../api'
import { useLogsViewScope } from '../usage-logs-provider'

function ErrorList(props: { errors: LogImportRowError[] }) {
  const { t } = useTranslation()
  if (props.errors.length === 0) return null
  return (
    <ul className='border-destructive/30 bg-destructive/5 max-h-40 space-y-1 overflow-y-auto rounded-md border p-2 text-xs'>
      {props.errors.slice(0, 20).map((error) => {
        const detail = error.message_key
          ? t(error.message_key, error.message_params)
          : error.message
        return (
          <li key={`${error.row}-${error.external_id ?? ''}-${error.message}`}>
            {t('Row {{row}}: {{message}}', {
              row: error.row,
              message: detail,
            })}
          </li>
        )
      })}
      {props.errors.length > 20 && (
        <li className='text-muted-foreground'>
          {t('And {{count}} more errors', {
            count: props.errors.length - 20,
          })}
        </li>
      )}
    </ul>
  )
}

/**
 * Admin-only CSV import for historical usage logs. Writes logs and usage
 * statistics without deducting user balances.
 */
export function ImportLogsDialog() {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const { isAdminView } = useLogsViewScope()
  const inputRef = useRef<HTMLInputElement>(null)
  const [open, setOpen] = useState(false)
  const [file, setFile] = useState<File | null>(null)
  const [busy, setBusy] = useState(false)
  const [preview, setPreview] = useState<LogImportPreviewResult | null>(null)
  const [result, setResult] = useState<LogImportResult | null>(null)

  if (!isAdminView) return null

  const resetState = () => {
    setFile(null)
    setPreview(null)
    setResult(null)
    if (inputRef.current) inputRef.current.value = ''
  }

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) resetState()
    setOpen(nextOpen)
  }

  const handleDownloadTemplate = async () => {
    try {
      await downloadLogImportTemplate()
    } catch (error) {
      handleServerError(error, t('Failed to download import template'))
    }
  }

  const handlePreview = async () => {
    if (!file) return
    setBusy(true)
    setResult(null)
    try {
      const response = await previewLogImport(file)
      const data = requireServerSuccess(response)
      setPreview(data.data ?? null)
    } catch (error) {
      handleServerError(error, t('Failed to preview import'))
    } finally {
      setBusy(false)
    }
  }

  const handleImport = async () => {
    if (!file) return
    setBusy(true)
    try {
      const response = await importLogs(file)
      const data = requireServerSuccess(response)
      const importResult = data.data ?? null
      setResult(importResult)
      setPreview(null)
      await queryClient.invalidateQueries({ queryKey: ['logs'] })
      await queryClient.invalidateQueries({ queryKey: ['usage-logs-stats'] })
      toast.success(
        t('Imported {{count}} logs', {
          count: importResult?.imported ?? 0,
        })
      )
    } catch (error) {
      handleServerError(error, t('Failed to import logs'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={handleOpenChange}
      trigger={
        <Button type='button' variant='outline'>
          {t('Import')}
        </Button>
      }
      title={t('Import logs')}
      description={t(
        'Upload the usage-log CSV template. Import writes historical logs and usage statistics only; it does not deduct user balances.'
      )}
      contentClassName='sm:max-w-lg'
      footer={
        <>
          <Button
            type='button'
            variant='outline'
            onClick={() => handleOpenChange(false)}
          >
            {t('Cancel')}
          </Button>
          <Button
            type='button'
            variant='outline'
            onClick={handlePreview}
            disabled={!file || busy}
            aria-busy={busy}
          >
            {busy && <Loader2 className='animate-spin' />}
            {t('Preview')}
          </Button>
          <Button
            type='button'
            onClick={handleImport}
            disabled={!file || busy}
            aria-busy={busy}
          >
            {busy && <Loader2 className='animate-spin' />}
            <Upload className='size-4' />
            {t('Import')}
          </Button>
        </>
      }
    >
      <div className='space-y-4'>
        <div className='flex flex-wrap items-center gap-2'>
          <Button
            type='button'
            variant='secondary'
            size='sm'
            onClick={handleDownloadTemplate}
          >
            <Download className='size-4' />
            {t('Download template')}
          </Button>
        </div>
        <Input
          ref={inputRef}
          type='file'
          accept='.csv,text/csv'
          onChange={(event) => {
            setPreview(null)
            setResult(null)
            setFile(event.target.files?.[0] ?? null)
          }}
        />
        {file && (
          <p className='text-muted-foreground text-sm'>
            {t('Selected file: {{name}}', { name: file.name })}
          </p>
        )}
        {preview && (
          <div className='space-y-2 text-sm'>
            <p>
              {t(
                'Preview: {{total}} rows, {{valid}} ready, {{duplicate}} duplicates, {{invalid}} invalid',
                {
                  total: preview.total,
                  valid: preview.valid,
                  duplicate: preview.duplicate,
                  invalid: preview.invalid,
                }
              )}
            </p>
            <ErrorList errors={preview.errors} />
          </div>
        )}
        {result && (
          <div className='space-y-2 text-sm'>
            <p>
              {t(
                'Result: {{imported}} imported, {{skipped}} skipped duplicates, {{failed}} failed',
                {
                  imported: result.imported,
                  skipped: result.skipped_duplicate,
                  failed: result.failed,
                }
              )}
            </p>
            <ErrorList errors={result.errors} />
          </div>
        )}
      </div>
    </Dialog>
  )
}
