import { describe, expect, it, vi } from 'vitest'

import { createWeatherClient } from './client'
import type { CombinedWeather, CurrentWeather, ForecastDay } from './types'

const mockLogger = {
  info: vi.fn(),
  warn: vi.fn(),
  error: vi.fn(),
  debug: vi.fn(),
}

const geoResult = [{ name: 'Paris', lat: 48.8566, lon: 2.3522, country: 'FR' }]

const currentResponse = {
  lat: 48.8566,
  lon: 2.3522,
  data: [
    {
      dt: 1_700_000_000,
      temp: 18.4,
      feels_like: 17.2,
      weather: [{ id: 800, main: 'Clear', description: 'sky is clear', icon: '01d' }],
    },
  ],
}

const forecastResponse = {
  lat: 48.8566,
  lon: 2.3522,
  data: [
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
}

const requestUrls = (mockRequest: ReturnType<typeof vi.fn>): string[] =>
  mockRequest.mock.calls.map(([options]) => String((options as { url: string }).url))

const createMockRequest = () =>
  vi.fn().mockImplementation(({ url }: { url: string }) => {
    if (url.includes('/geo/1.0/direct')) {
      return Promise.resolve(geoResult)
    }

    if (url.includes('/onecall/current')) {
      return Promise.resolve(currentResponse)
    }

    if (url.includes('/timeline/1day')) {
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
    it('should geocode then fetch current weather', async () => {
      const mockRequest = createMockRequest()
      const client = createWeatherClient({ token: 'test-token' })
      const api = client({ logger: mockLogger, request: mockRequest })

      const result = (await api.current!({ city: 'Paris', country: 'FR' })) as CurrentWeather

      expect(mockRequest).toHaveBeenCalledWith(
        expect.objectContaining({
          url: expect.stringContaining('/geo/1.0/direct'),
          method: 'GET',
        }),
      )
      expect(mockRequest).toHaveBeenCalledWith(
        expect.objectContaining({
          url: expect.stringContaining('/data/4.0/onecall/current'),
        }),
      )

      const geoUrl = requestUrls(mockRequest).find((url) => url.includes('/geo/1.0/direct'))
      expect(geoUrl).toContain('q=Paris%2CFR')
      expect(geoUrl).toContain('appid=test-token')

      const currentUrl = requestUrls(mockRequest).find((url) => url.includes('/onecall/current'))
      expect(currentUrl).toContain('lat=48.8566')
      expect(currentUrl).toContain('lon=2.3522')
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

    it('should reuse the geocode cache for the same city', async () => {
      const mockRequest = createMockRequest()
      const client = createWeatherClient({ token: 'test-token' })
      const api = client({ logger: mockLogger, request: mockRequest })

      await api.current!({ city: 'Paris', country: 'FR' })
      await api.current!({ city: 'Paris', country: 'FR' })

      const geoCalls = requestUrls(mockRequest).filter((url) => url.includes('/geo/1.0/direct'))
      expect(geoCalls).toHaveLength(1)
    })

    it('should throw when the city cannot be geocoded', async () => {
      const mockRequest = vi.fn().mockResolvedValue([])
      const client = createWeatherClient({ token: 'test-token' })
      const api = client({ logger: mockLogger, request: mockRequest })

      await expect(api.current!({ city: 'Narnia', country: 'XX' })).rejects.toThrow(
        'Weather API error: location not found for Narnia, XX',
      )
    })
  })

  describe('forecast endpoint', () => {
    it('should slice the daily timeline to the requested limit', async () => {
      const mockRequest = createMockRequest()
      const client = createWeatherClient({ token: 'test-token' })
      const api = client({ logger: mockLogger, request: mockRequest })

      const result = (await api.forecast!({
        city: 'Paris',
        country: 'FR',
        limit: 2,
      })) as ForecastDay[]

      expect(mockRequest).toHaveBeenCalledWith(
        expect.objectContaining({
          url: expect.stringContaining('/data/4.0/onecall/timeline/1day'),
        }),
      )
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

      expect(result).toHaveLength(3)
    })
  })

  describe('combined endpoint', () => {
    it('should geocode once and fetch current and forecast in parallel', async () => {
      const mockRequest = createMockRequest()
      const client = createWeatherClient({ token: 'test-token' })
      const api = client({ logger: mockLogger, request: mockRequest })

      const result = (await api.combined!({
        city: 'Paris',
        country: 'FR',
        lang: 'fr',
        limit: 2,
      })) as CombinedWeather

      const geoCalls = requestUrls(mockRequest).filter((url) => url.includes('/geo/1.0/direct'))
      expect(geoCalls).toHaveLength(1)

      expect(result.current.temp).toBe(18.4)
      expect(result.forecast).toHaveLength(2)

      const currentUrl = requestUrls(mockRequest).find((url) => url.includes('/onecall/current'))
      expect(currentUrl).toContain('lang=fr')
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
