import { render, screen } from '@testing-library/react'
import { BrowserRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { LandingPage } from '../pages/LandingPage'

describe('LandingPage intro', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('shows the ResolveX landing page behind the supplied intro animation', () => {
    vi.stubGlobal('matchMedia', vi.fn(() => ({ matches: false })))

    render(
      <BrowserRouter>
        <LandingPage />
      </BrowserRouter>
    )

    expect(screen.getByRole('heading', { name: /turn issues into resolutions/i })).toBeInTheDocument()
    expect(screen.getByTitle('ResolveX intro animation')).toHaveAttribute('src', '/intro.html')
  })
})
