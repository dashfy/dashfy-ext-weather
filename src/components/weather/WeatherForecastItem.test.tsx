import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { WeatherForecastItem } from './WeatherForecastItem'

const temp = { min: 12.1, max: 20.4 }
const weather = [{ id: 800, main: 'Clear', description: 'sky is clear', icon: '01d' }]

describe('WeatherForecastItem', () => {
  it('should display the weather description', () => {
    render(<WeatherForecastItem temp={temp} weather={weather} />)

    expect(screen.getByText('sky is clear')).toBeTruthy()
  })

  it('should render rounded min and max temperatures', () => {
    render(<WeatherForecastItem temp={temp} weather={weather} />)

    expect(screen.getByText(/min\./)).toBeTruthy()
    expect(screen.getByText(/12°C/)).toBeTruthy()
    expect(screen.getByText(/max\./)).toBeTruthy()
    expect(screen.getByText(/20°C/)).toBeTruthy()
  })
})
