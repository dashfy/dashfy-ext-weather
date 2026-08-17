import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { Weather } from './Weather'

vi.mock('@getdashfy/ui', async () => {
  const actual = await vi.importActual('@getdashfy/ui')
  return {
    ...actual,
    useApiSubscription: vi.fn(),
  }
})

const { useApiSubscription } = await import('@getdashfy/ui')

const combinedWeather = {
  current: {
    temp: 18.4,
    feelsLike: 17.2,
    weather: [{ id: 800, main: 'Clear', description: 'sky is clear', icon: '01d' }],
    city: 'Paris',
    country: 'FR',
    units: 'metric' as const,
  },
  forecast: [
    {
      dt: 1_700_000_000,
      temp: { min: 12.1, max: 20.4 },
      weather: [{ id: 800, main: 'Clear', description: 'clear sky', icon: '01d' }],
    },
    {
      dt: 1_700_086_400,
      temp: { min: 11.0, max: 19.2 },
      weather: [{ id: 500, main: 'Rain', description: 'light rain', icon: '10d' }],
    },
  ],
}

describe('Weather', () => {
  it('should render loading state', () => {
    vi.mocked(useApiSubscription).mockReturnValue({
      data: null,
      error: null,
      loading: true,
      lastUpdate: undefined,
    })

    render(<Weather city="Paris" country="FR" />)

    expect(screen.getByText('Weather')).toBeTruthy()
    expect(screen.getByText('Paris - FR')).toBeTruthy()
    expect(screen.getByText('Loading...')).toBeTruthy()
  })

  it('should render error state', () => {
    vi.mocked(useApiSubscription).mockReturnValue({
      data: null,
      error: 'Failed to fetch weather',
      loading: false,
      lastUpdate: Date.now(),
    })

    render(<Weather city="Paris" country="FR" />)

    expect(screen.getByText(/Failed to fetch weather/i)).toBeTruthy()
  })

  it('should render empty state when current weather is missing', () => {
    vi.mocked(useApiSubscription).mockReturnValue({
      data: { current: null, forecast: [] },
      error: null,
      loading: false,
      lastUpdate: Date.now(),
    })

    render(<Weather city="Paris" country="FR" />)

    expect(screen.getByText(/No weather data for Paris, FR/i)).toBeTruthy()
  })

  it('should display current weather and forecast', () => {
    vi.mocked(useApiSubscription).mockReturnValue({
      data: combinedWeather,
      error: null,
      loading: false,
      lastUpdate: Date.now(),
    })

    render(<Weather city="Paris" country="FR" />)

    expect(screen.getByText('Paris - FR')).toBeTruthy()
    expect(screen.getByText('sky is clear')).toBeTruthy()
    expect(screen.getByText('18')).toBeTruthy()
    expect(screen.getByText('°C')).toBeTruthy()
    expect(screen.getByText('clear sky')).toBeTruthy()
    expect(screen.getByText('light rain')).toBeTruthy()
  })

  it('should pass city, country, lang, and limit to the API', () => {
    vi.mocked(useApiSubscription).mockReturnValue({
      data: combinedWeather,
      error: null,
      loading: false,
      lastUpdate: Date.now(),
    })

    render(<Weather city="Tokyo" country="JP" lang="en" limit={3} />)

    expect(useApiSubscription).toHaveBeenCalledWith({
      api: 'weather',
      endpoint: 'combined',
      params: { city: 'Tokyo', country: 'JP', lang: 'en', limit: 3 },
    })
  })

  it('should use custom API, endpoint, and title', () => {
    vi.mocked(useApiSubscription).mockReturnValue({
      data: combinedWeather,
      error: null,
      loading: false,
      lastUpdate: Date.now(),
    })

    render(<Weather api="customApi" city="Paris" country="FR" endpoint="current" title="Météo" />)

    expect(screen.getByText('Météo')).toBeTruthy()
    expect(useApiSubscription).toHaveBeenCalledWith({
      api: 'customApi',
      endpoint: 'current',
      params: { city: 'Paris', country: 'FR', lang: 'en', limit: 3 },
    })
  })
})
