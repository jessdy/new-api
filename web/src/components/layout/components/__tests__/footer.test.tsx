import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, test, vi } from 'vitest'

import { Footer } from '@/components/layout/components/footer'
import { useSystemConfig } from '@/hooks/use-system-config'

vi.mock('@tanstack/react-router', () => ({
  Link: (props: {
    to: string
    children: React.ReactNode
    className?: string
  }) => (
    <a href={props.to} className={props.className}>
      {props.children}
    </a>
  ),
}))

vi.mock('@/hooks/use-status', () => ({
  useStatus: () => ({ status: undefined }),
}))

vi.mock('@/hooks/use-system-config', () => ({
  useSystemConfig: vi.fn(),
}))

const ICP_LINK_NAME = /黔ICP备2026017239号-1/

beforeEach(() => {
  vi.mocked(useSystemConfig).mockReturnValue({
    systemName: 'Test Site',
    logo: '',
    footerHtml: '',
    demoSiteEnabled: false,
  } as unknown as ReturnType<typeof useSystemConfig>)
})

describe('Footer ICP filing number', () => {
  test('default footer links the filing number to the MIIT lookup site', () => {
    render(<Footer />)

    const link = screen.getByRole('link', { name: ICP_LINK_NAME })
    expect(link).toHaveAttribute('href', 'https://beian.miit.gov.cn/')
    expect(link).toHaveAttribute('target', '_blank')
    expect(link).toHaveAttribute('rel', 'noopener noreferrer')
  })

  test('custom footer HTML layout still shows the filing number', () => {
    vi.mocked(useSystemConfig).mockReturnValue({
      systemName: 'Test Site',
      logo: '',
      footerHtml: '<span>custom</span>',
      demoSiteEnabled: false,
    } as unknown as ReturnType<typeof useSystemConfig>)

    render(<Footer />)

    expect(screen.getByRole('link', { name: ICP_LINK_NAME })).toHaveAttribute(
      'href',
      'https://beian.miit.gov.cn/'
    )
  })
})
