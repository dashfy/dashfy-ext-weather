import { afterEach, describe, expect, it, vi } from 'vitest'

import { getWeatherIcon, icon } from './WeatherCodeHelper'

describe('icon', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('should map known OpenWeather codes', () => {
    expect(icon(800)).toBe('clear-sky')
    expect(icon(801)).toBe('few-clouds')
    expect(icon(500)).toBe('light-rain')
    expect(icon(600)).toBe('light-snow')
    expect(icon(211)).toBe('thunderstorm')
    expect(icon(301)).toBe('drizzle')
    expect(icon(741)).toBe('fog')
  })

  it('should warn and fall back for unknown codes', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)

    expect(icon(999)).toBe('no-code')
    expect(warn).toHaveBeenCalledWith('No icon defined for code "999"')
  })
})

describe('getWeatherIcon', () => {
  it('should return a component for known and unknown codes', () => {
    expect(getWeatherIcon(800)).toBeTruthy()
    expect(getWeatherIcon(999)).toBeTruthy()
    expect(getWeatherIcon(800)).not.toBe(getWeatherIcon(500))
  })
})
