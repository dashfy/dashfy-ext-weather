# `@getdashfy/ext-weather`

![Full README Row](https://shieldcn.dev/group/npm/@getdashfy/ext-weather+github/stars/dashfy/dashfy-ext-weather+github/ci/dashfy/dashfy-ext-weather+github/license/dashfy/dashfy-ext-weather.svg?variant=branded&size=xs)

[![Deploy on Railway](https://railway.com/button.svg)](https://railway.com/deploy/dashfy?referralCode=INMsTa&utm_medium=integration&utm_source=template&utm_campaign=generic)

> Weather extension for [Dashfy](https://github.com/dashfy/dashfy) - Current conditions and multi-day forecasts via [OpenWeatherMap](https://openweathermap.org/).

This extension provides a widget to display current weather and a daily forecast for any city and country.

## Features

- **Current conditions**: Temperature, description, and weather icon for a city
- **Multi-day forecast**: Configurable number of forecast days with min/max temperatures
- **City and country**: Display weather for any city and country using `city` and `country` widget parameters
- **Localized descriptions**: Pass `lang` to get weather text in your language
- **Real-time updates**: Automatic data refresh via WebSocket subscriptions
- **Theme support**: Works with all Dashfy themes (light/dark mode)

## Installation

Install with your favorite package manager:

#### `npm`

```bash
npm install @getdashfy/ext-weather
```

#### `pnpm`

```bash
pnpm add @getdashfy/ext-weather
```

#### `yarn`

```bash
yarn add @getdashfy/ext-weather
```

#### `bun`

```bash
bun add @getdashfy/ext-weather
```

## Quick start

### 1. Server setup

Register the weather API client in your Dashfy server (`dashfy.server.ts`):

```ts
import { Dashfy } from '@getdashfy/server'
import { createWeatherClient } from '@getdashfy/ext-weather/client'

// Create a new Dashfy server instance
const dashfy = new Dashfy()

// Load dashboard configuration
await dashfy.configureFromFile('./dashfy.config.yml')

// Register Weather API
// Get your key at: https://openweathermap.org/
// Set it with: export WEATHER_API_TOKEN=your_api_key in .env file
dashfy.registerApi(
  'weather',
  createWeatherClient({
    token: process.env.WEATHER_API_TOKEN!,
  }),
)

// Start server
await dashfy.start()
```

### 2. Client setup

Register weather widgets in your React application (`App.tsx`):

```tsx
import { WidgetRegistry } from '@getdashfy/ui'
import { Weather } from '@getdashfy/ext-weather'

// Register Weather extension
WidgetRegistry.addExtension('weather', {
  Weather,
})
```

### 3. Dashboard configuration

Add weather widgets to your dashboard configuration (`dashfy.config.yml`):

```yaml
dashboards:
  - title: Weather Dashboard
    columns: 3
    rows: 1
    widgets:
      - extension: weather
        widget: Weather
        city: Paris
        country: FR
        lang: fr
        limit: 2
        x: 0
        y: 0
        columns: 1
        rows: 1

      - extension: weather
        widget: Weather
        city: Tokyo
        country: JP
        lang: en
        limit: 3
        x: 1
        y: 0
        columns: 1
        rows: 1

      - extension: weather
        widget: Weather
        city: Barcelona
        country: ES
        lang: es
        limit: 4
        x: 2
        y: 0
        columns: 1
        rows: 1
```

## Weather client configuration

This extension uses the free [Current Weather](https://openweathermap.org/current) and [Daily Forecast 16 Days](https://openweathermap.org/forecast16) APIs. City and country are passed as `q=city,country`. A standard free OpenWeatherMap key is enough — no One Call subscription is required.

### Authentication

An API token is **required**.

#### Creating an API key

1. Sign up at [OpenWeatherMap](https://openweathermap.org/)
2. Open the [API keys](https://home.openweathermap.org/api_keys) tab in your account
3. Copy the key (the free Current Weather & Forecast plan is enough)

#### Configuration options

```ts
createWeatherClient({
  // OpenWeatherMap API key (required)
  token: process.env.WEATHER_API_TOKEN!,

  // OpenWeatherMap API base URL
  baseUrl: 'https://api.openweathermap.org', // default

  // Request timeout in milliseconds
  timeout: 10_000, // default

  // Units of measurement: 'standard' (Kelvin), 'metric' (°C), or 'imperial' (°F)
  units: 'metric', // default
})
```

#### Environment variables

```bash
WEATHER_API_TOKEN=your_api_key_here
```

```ts
createWeatherClient({
  token: process.env.WEATHER_API_TOKEN!,
})
```

## API endpoints

`createWeatherClient` registers the endpoints below. Widgets subscribe to them through the `endpoint` parameter, and you can call any of them from your own custom widgets.

| Endpoint   | Parameters                         | Returns                                       |
| ---------- | ---------------------------------- | --------------------------------------------- |
| `current`  | `city`, `country`, `lang`          | Current conditions for a city                 |
| `forecast` | `city`, `country`, `lang`, `limit` | Daily forecast, sliced to `limit` (default 3) |
| `combined` | `city`, `country`, `lang`, `limit` | Current conditions plus daily forecast        |

`current` and `forecast` have no built-in widget of their own — the `Weather` widget uses `combined`. They are available for custom widgets.

## Available widgets

### `Weather`

Show current weather and a multi-day forecast for a given city and country.

**Parameters:**

| Parameter  | Type   | Required | Default      | Description                                 |
| ---------- | ------ | -------- | ------------ | ------------------------------------------- |
| `city`     | string | yes      | -            | The city you want to display weather for    |
| `country`  | string | yes      | -            | The country you want to display weather for |
| `lang`     | string | no       | `"en"`       | Lang used to display weather info           |
| `limit`    | number | no       | `3`          | Limit displayed forecast days               |
| `title`    | string | no       | `"Weather"`  | Custom widget title                         |
| `api`      | string | no       | `"weather"`  | API subscription ID                         |
| `endpoint` | string | no       | `"combined"` | API endpoint to call                        |

**Example:**

```yaml
- extension: weather
  widget: Weather
  city: Paris
  country: FR
  lang: fr
  limit: 2
  columns: 1
  rows: 1
```

**Example (Tokyo):**

```yaml
- extension: weather
  widget: Weather
  city: Tokyo
  country: JP
  lang: en
  limit: 3
  columns: 1
  rows: 1
```

**Example (Barcelona):**

```yaml
- extension: weather
  widget: Weather
  city: Barcelona
  country: ES
  lang: es
  limit: 4
  columns: 1
  rows: 1
```

`lang` accepts the language codes documented by the [Current Weather API](https://openweathermap.org/current) (for example `en`, `fr`, `es`, `pt_br`, `zh_cn`).

## Troubleshooting

### Missing API token

**Solution:** Set `WEATHER_API_TOKEN` and pass it to `createWeatherClient({ token })`. The client throws if the token is empty.

### City not found

**Solution:** Check the city name and country code (ISO 3166, for example `FR`, `JP`, `US`). The client queries `q=city,country`.

### 401 Unauthorized

**Solution:** The API key is missing, invalid, or not active yet. Confirm the key at [API keys](https://home.openweathermap.org/api_keys). New keys can take a few minutes to activate.

### 429 Too Many Requests

**Solution:** The daily quota for the key was exceeded. Wait for the quota to reset, or raise the limit in your OpenWeather account.

## Contributing

Contributions are welcome. For issues and pull requests related to the extension, use the [dashfy/dashfy-ext-weather](https://github.com/dashfy/dashfy-ext-weather) repository. Framework contributions belong in [dashfy/dashfy](https://github.com/dashfy/dashfy).

## Community

Join the community on [Dashfy's Discord server](https://dashfy.dev/discord) to discuss the project, ask questions, or get help.

Join the conversation on X (Twitter) and follow [@dashfydev](https://x.com/dashfydev) for updates and announcements.

## License

This project is licensed under the AGPL-3.0 License - see the [LICENSE](./LICENSE) file for details.
