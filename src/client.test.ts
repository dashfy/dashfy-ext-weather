import { describe, expect, it, vi } from 'vitest'

import { createWeatherClient } from './client'
import type { CombinedWeather, CurrentWeather, ForecastDay } from './types'

const mockLogger = {
  info: vi.fn(),
  warn: vi.fn(),
  error: vi.fn(),
  debug: vi.fn(),
}

const currentResponse = {
  name: 'Paris',
  weather: [{ id: 800, main: 'Clear', description: 'sky is clear', icon: '01d' }],
  main: {
    temp: 18.4,
    feels_like: 17.2,
  },
  sys: { country: 'FR' },
  dt: 1_700_000_000,
  cod: 200,
}

const forecastResponse = {
  city: { name: 'Paris', country: 'FR' },
  cnt: 4,
  list: [
    {
      dt: 1_700_000_000,
      temp: { min: 12.1, max: 20.4 },
      weather: [{ id: 800, main: 'Clear', description: 'sky is clear', icon: '01d' }],
    },
    {
      dt: 1_700_086_400,
      temp: { min: 11.0, max: 19.2 },
      weather: [{ id: 801, main: 'Clouds', description: 'few clouds', icon: '02d' }],
    },
    {
      dt: 1_700_172_800,
      temp: { min: 10.5, max: 18.0 },
      weather: [{ id: 500, main: 'Rain', description: 'light rain', icon: '10d' }],
    },
    {
      dt: 1_700_259_200,
      temp: { min: 9.0, max: 16.0 },
      weather: [{ id: 600, main: 'Snow', description: 'light snow', icon: '13d' }],
    },
  ],
  cod: '200',
}

const requestUrls = (mockRequest: ReturnType<typeof vi.fn>): string[] =>
  mockRequest.mock.calls.map(([options]) => String((options as { url: string }).url))

const createMockRequest = () =>
  vi.fn().mockImplementation(({ url }: { url: string }) => {
    if (url.includes('/data/2.5/weather')) {
      return Promise.resolve(currentResponse)
    }

    if (url.includes('/data/2.5/forecast/daily')) {
      return Promise.resolve(forecastResponse)
    }

    return Promise.reject(new Error(`Unexpected URL: ${url}`))
  })

describe('createWeatherClient', () => {
  it('should create a client with a token', () => {
    const client = createWeatherClient({ token: 'test-token' })
    expect(client).toBeDefined()
    expect(typeof client).toBe('function')
  })

  it('should throw when token is missing', () => {
    expect(() => {
      createWeatherClient({ token: '' })
    }).toThrow('@getdashfy/ext-weather requires an OpenWeatherMap API token')
  })

  it('should throw when request helper is not provided', () => {
    const client = createWeatherClient({ token: 'test-token' })
    expect(() => {
      client({ logger: mockLogger, request: undefined })
    }).toThrow('@getdashfy/ext-weather requires the request helper')
  })

  describe('current endpoint', () => {
    it('should fetch current weather by city and country', async () => {
      const mockRequest = createMockRequest()
      const client = createWeatherClient({ token: 'test-token' })
      const api = client({ logger: mockLogger, request: mockRequest })

      const result = (await api.current!({ city: 'Paris', country: 'FR' })) as CurrentWeather

      expect(mockRequest).toHaveBeenCalledWith(
        expect.objectContaining({
          url: expect.stringContaining('/data/2.5/weather'),
          method: 'GET',
        }),
      )

      const currentUrl = requestUrls(mockRequest).find((url) => url.includes('/data/2.5/weather'))
      expect(currentUrl).toContain('q=Paris%2CFR')
      expect(currentUrl).toContain('units=metric')
      expect(currentUrl).toContain('lang=en')
      expect(currentUrl).toContain('appid=test-token')

      expect(result).toEqual({
        temp: 18.4,
        feelsLike: 17.2,
        weather: [{ id: 800, main: 'Clear', description: 'sky is clear', icon: '01d' }],
        city: 'Paris',
        country: 'FR',
        units: 'metric',
      })
    })
  })

  describe('forecast endpoint', () => {
    it('should request the daily forecast with cnt and slice to the limit', async () => {
      const mockRequest = createMockRequest()
      const client = createWeatherClient({ token: 'test-token' })
      const api = client({ logger: mockLogger, request: mockRequest })

      const result = (await api.forecast!({
        city: 'Paris',
        country: 'FR',
        limit: 2,
      })) as ForecastDay[]

      const forecastUrl = requestUrls(mockRequest).find((url) =>
        url.includes('/data/2.5/forecast/daily'),
      )
      expect(forecastUrl).toContain('q=Paris%2CFR')
      expect(forecastUrl).toContain('cnt=2')
      expect(forecastUrl).toContain('units=metric')
      expect(forecastUrl).toContain('appid=test-token')

      expect(result).toHaveLength(2)
      expect(result[0]).toEqual({
        dt: 1_700_000_000,
        temp: { min: 12.1, max: 20.4 },
        weather: [{ id: 800, main: 'Clear', description: 'sky is clear', icon: '01d' }],
      })
    })

    it('should default the forecast limit to 3', async () => {
      const mockRequest = createMockRequest()
      const client = createWeatherClient({ token: 'test-token' })
      const api = client({ logger: mockLogger, request: mockRequest })

      const result = (await api.forecast!({ city: 'Paris', country: 'FR' })) as ForecastDay[]

      const forecastUrl = requestUrls(mockRequest).find((url) =>
        url.includes('/data/2.5/forecast/daily'),
      )
      expect(forecastUrl).toContain('cnt=3')
      expect(result).toHaveLength(3)
    })
  })

  describe('combined endpoint', () => {
    it('should fetch current and forecast in parallel', async () => {
      const mockRequest = createMockRequest()
      const client = createWeatherClient({ token: 'test-token' })
      const api = client({ logger: mockLogger, request: mockRequest })

      const result = (await api.combined!({
        city: 'Paris',
        country: 'FR',
        lang: 'fr',
        limit: 2,
      })) as CombinedWeather

      expect(requestUrls(mockRequest)).toHaveLength(2)
      expect(result.current.temp).toBe(18.4)
      expect(result.forecast).toHaveLength(2)

      const currentUrl = requestUrls(mockRequest).find((url) => url.includes('/data/2.5/weather'))
      expect(currentUrl).toContain('lang=fr')
      expect(currentUrl).toContain('q=Paris%2CFR')

      const forecastUrl = requestUrls(mockRequest).find((url) =>
        url.includes('/data/2.5/forecast/daily'),
      )
      expect(forecastUrl).toContain('lang=fr')
      expect(forecastUrl).toContain('cnt=2')
    })
  })

  describe('errors', () => {
    it('should wrap request failures', async () => {
      const mockRequest = vi.fn().mockRejectedValue(new Error('network down'))
      const client = createWeatherClient({ token: 'test-token' })
      const api = client({ logger: mockLogger, request: mockRequest })

      await expect(api.current!({ city: 'Paris', country: 'FR' })).rejects.toThrow(
        'Weather API error: network down',
      )
    })

    it('should wrap OpenWeather error payloads', async () => {
      const mockRequest = vi.fn().mockResolvedValue({
        cod: 401,
        message: 'Invalid API key',
      })
      const client = createWeatherClient({ token: 'test-token' })
      const api = client({ logger: mockLogger, request: mockRequest })

      await expect(api.current!({ city: 'Paris', country: 'FR' })).rejects.toThrow(
        'Weather API error: Invalid API key',
      )
    })
  })
})
