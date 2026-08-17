import { describe, expect, it } from 'vitest'

import {
  formatTempUnit,
  geocodeCacheKey,
  getOpenWeatherErrorMessage,
  isOpenWeatherError,
  roundTemp,
} from './utils'

describe('geocodeCacheKey', () => {
  it('should lowercase and join city and country', () => {
    expect(geocodeCacheKey('Paris', 'FR')).toBe('paris|fr')
  })

  it('should trim whitespace', () => {
    expect(geocodeCacheKey('  Tokyo  ', ' JP ')).toBe('tokyo|jp')
  })
})

describe('roundTemp', () => {
  it('should round to the nearest integer', () => {
    expect(roundTemp(18.4)).toBe(18)
    expect(roundTemp(18.5)).toBe(19)
  })
})

describe('formatTempUnit', () => {
  it('should return Celsius for metric', () => {
    expect(formatTempUnit('metric')).toBe('°C')
  })

  it('should return Fahrenheit for imperial', () => {
    expect(formatTempUnit('imperial')).toBe('°F')
  })

  it('should return Kelvin for standard', () => {
    expect(formatTempUnit('standard')).toBe('K')
  })

  it('should default to Celsius', () => {
    expect(formatTempUnit()).toBe('°C')
  })
})

describe('isOpenWeatherError', () => {
  it('should detect numeric error codes', () => {
    expect(isOpenWeatherError({ cod: 401, message: 'Invalid API key' })).toBe(true)
  })

  it('should detect string error codes', () => {
    expect(isOpenWeatherError({ cod: '404', message: 'Not found' })).toBe(true)
  })

  it('should ignore successful payloads', () => {
    expect(isOpenWeatherError({ lat: 48.85, lon: 2.35, data: [] })).toBe(false)
    expect(isOpenWeatherError({ cod: 200, message: 'ok' })).toBe(false)
  })
})

describe('getOpenWeatherErrorMessage', () => {
  it('should return the API message', () => {
    expect(getOpenWeatherErrorMessage({ cod: 401, message: 'Invalid API key' })).toBe(
      'Invalid API key',
    )
  })
})
