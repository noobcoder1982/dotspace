import { memo, useCallback, useEffect, useState } from 'react'
import {
  Cloud,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSnow,
  Droplets,
  MapPin,
  RefreshCw,
  Search,
  Sun,
  Wind,
  X,
} from 'lucide-react'
import type { WidgetProps } from './types'
import { cn } from '../lib/util'

interface WeatherCache {
  city: string
  country?: string
  lat: number
  lon: number
  tempC: number
  feelsC: number
  humidity: number
  windKmh: number
  code: number
  highC: number
  lowC: number
  daily: { date: string; code: number; maxC: number; minC: number }[]
  fetchedAt: number
}

const SAMPLE_WEATHER: WeatherCache = {
  city: 'San Francisco',
  country: 'US',
  lat: 37.77,
  lon: -122.42,
  tempC: 19,
  feelsC: 18,
  humidity: 62,
  windKmh: 14,
  code: 2,
  highC: 22,
  lowC: 13,
  daily: [
    { date: '2026-12-13', code: 2, maxC: 22, minC: 13 },
    { date: '2026-12-14', code: 0, maxC: 24, minC: 14 },
    { date: '2026-12-15', code: 3, maxC: 19, minC: 12 },
    { date: '2026-12-16', code: 61, maxC: 16, minC: 11 },
    { date: '2026-12-17', code: 1, maxC: 21, minC: 12 },
  ],
  fetchedAt: 0,
}

function wmoInfo(code: number): { label: string; Icon: typeof Sun } {
  if (code === 0) return { label: 'Clear sky', Icon: Sun }
  if (code <= 2) return { label: 'Partly cloudy', Icon: Cloud }
  if (code === 3) return { label: 'Overcast', Icon: Cloud }
  if (code === 45 || code === 48) return { label: 'Foggy', Icon: CloudFog }
  if (code >= 51 && code <= 67) return { label: 'Rain', Icon: CloudRain }
  if (code >= 71 && code <= 77) return { label: 'Snow', Icon: CloudSnow }
  if (code >= 80 && code <= 82) return { label: 'Showers', Icon: CloudRain }
  if (code >= 85 && code <= 86) return { label: 'Snow showers', Icon: CloudSnow }
  if (code >= 95) return { label: 'Thunderstorm', Icon: CloudLightning }
  return { label: 'Cloudy', Icon: Cloud }
}

function fmtTemp(c: number, unit: 'C' | 'F') {
  return unit === 'F' ? Math.round((c * 9) / 5 + 32) : Math.round(c)
}

function shortDay(iso: string) {
  const d = new Date(iso + 'T12:00:00')
  return d.toLocaleDateString(undefined, { weekday: 'short' })
}

function Weather({ data, width, height, update, preview }: WidgetProps) {
  const unit: 'C' | 'F' = data.unit === 'F' ? 'F' : 'C'
  const cache: WeatherCache | null = data.cache ?? (preview ? SAMPLE_WEATHER : null)
  const [loading, setLoading] = useState(false)
  const [searching, setSearching] = useState(false)
  const [query, setQuery] = useState('')
  const [error, setError] = useState('')

  const expanded = width >= 320 || height >= 250

  const fetchByCoords = useCallback(
    async (lat: number, lon: number, city: string, country?: string) => {
      setLoading(true)
      setError('')
      try {
        const url =
          `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
          `&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m` +
          `&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=5`
        const res = await fetch(url)
        if (!res.ok) throw new Error('Weather unavailable')
        const json = await res.json()
        const cur = json.current
        const daily = (json.daily?.time ?? []).map((t: string, i: number) => ({
          date: t,
          code: json.daily.weather_code[i] ?? 0,
          maxC: json.daily.temperature_2m_max[i] ?? cur.temperature_2m,
          minC: json.daily.temperature_2m_min[i] ?? cur.temperature_2m,
        }))
        const next: WeatherCache = {
          city,
          country,
          lat,
          lon,
          tempC: cur.temperature_2m,
          feelsC: cur.apparent_temperature,
          humidity: cur.relative_humidity_2m,
          windKmh: cur.wind_speed_10m,
          code: cur.weather_code,
          highC: daily[0]?.maxC ?? cur.temperature_2m,
          lowC: daily[0]?.minC ?? cur.temperature_2m,
          daily,
          fetchedAt: Date.now(),
        }
        update({ cache: next, city }, false)
      } catch {
        setError('Could not load weather')
      } finally {
        setLoading(false)
      }
    },
    [update],
  )

  const searchCity = async (name: string) => {
    const q = name.trim()
    if (!q) return
    setLoading(true)
    setError('')
    try {
      const res = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=1&language=en&format=json`)
      const json = await res.json()
      const hit = json.results?.[0]
      if (!hit) {
        setError('City not found')
        setLoading(false)
        return
      }
      setSearching(false)
      setQuery('')
      await fetchByCoords(hit.latitude, hit.longitude, hit.name, hit.country_code)
    } catch {
      setError('Search failed')
      setLoading(false)
    }
  }

  useEffect(() => {
    if (preview) return
    const stale = !cache || Date.now() - cache.fetchedAt > 15 * 60 * 1000
    if (!stale) return

    if (cache) {
      void fetchByCoords(cache.lat, cache.lon, cache.city, cache.country)
      return
    }

    if (data.city) {
      void searchCity(String(data.city))
      return
    }

    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          void fetchByCoords(pos.coords.latitude, pos.coords.longitude, 'Local')
        },
        () => {
          void fetchByCoords(51.5072, -0.1276, 'London', 'GB')
        },
        { timeout: 5000 },
      )
    } else {
      void fetchByCoords(51.5072, -0.1276, 'London', 'GB')
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preview])

  const w = cache ?? SAMPLE_WEATHER
  const { label, Icon } = wmoInfo(w.code)

  return (
    <div className="flex h-full flex-col justify-between">
      <div className="flex items-center justify-between gap-2">
        {searching ? (
          <form
            onSubmit={(e) => {
              e.preventDefault()
              void searchCity(query)
            }}
            className="flex min-w-0 flex-1 items-center gap-1.5 rounded bg-raised px-2 py-1"
          >
            <Search size={12} className="shrink-0 text-faint" />
            <input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="City name..."
              className="min-w-0 flex-1 bg-transparent text-[12px] text-fg outline-none placeholder:text-faint"
            />
            <button
              type="button"
              onClick={() => setSearching(false)}
              aria-label="Cancel search"
              className="text-faint hover:text-fg"
            >
              <X size={12} />
            </button>
          </form>
        ) : (
          <button
            onClick={() => !preview && setSearching(true)}
            className="group flex min-w-0 items-center gap-1.5 text-left"
            title="Change location"
          >
            <MapPin size={12} className="shrink-0 text-coral" />
            <span className="truncate text-[12.5px] font-medium text-fg group-hover:text-coral">
              {w.city}
              {w.country ? `, ${w.country}` : ''}
            </span>
          </button>
        )}

        <div className="flex shrink-0 items-center gap-1">
          <button
            onClick={() => update({ unit: unit === 'C' ? 'F' : 'C' }, true)}
            className="rounded px-1.5 py-0.5 font-mono text-[10.5px] text-muted hover:bg-raised hover:text-fg"
            title="Toggle °C / °F"
          >
            °{unit}
          </button>
          {!preview && (
            <button
              onClick={() => cache && void fetchByCoords(cache.lat, cache.lon, cache.city, cache.country)}
              aria-label="Refresh weather"
              className="grid size-6 place-items-center rounded text-faint hover:bg-raised hover:text-fg"
            >
              <RefreshCw size={11} className={cn(loading && 'animate-spin')} />
            </button>
          )}
        </div>
      </div>

      {error && <div className="text-[11px] text-coral">{error}</div>}

      <div className="my-auto flex items-center justify-between gap-3 py-1">
        <div>
          <div className="tnum text-[40px] font-light leading-none tracking-[-0.04em] text-fg">
            {fmtTemp(w.tempC, unit)}°
          </div>
          <div className="mt-1.5 text-[12px] text-muted">{label}</div>
          <div className="tnum mt-0.5 font-mono text-[10.5px] text-faint">
            H:{fmtTemp(w.highC, unit)}° · L:{fmtTemp(w.lowC, unit)}°
          </div>
        </div>
        <div className="grid size-14 shrink-0 place-items-center rounded-2xl bg-raised/70 text-coral">
          <Icon size={28} strokeWidth={1.6} />
        </div>
      </div>

      {expanded && (
        <div className="space-y-2.5 border-t border-line pt-2.5">
          <div className="flex items-center justify-between font-mono text-[10.5px] text-muted">
            <span className="flex items-center gap-1">
              <Droplets size={11} className="text-faint" /> {Math.round(w.humidity)}%
            </span>
            <span className="flex items-center gap-1">
              <Wind size={11} className="text-faint" /> {Math.round(w.windKmh)} km/h
            </span>
            <span className="tnum text-faint">Feels {fmtTemp(w.feelsC, unit)}°</span>
          </div>

          {w.daily.length > 0 && (
            <div className="grid grid-cols-5 gap-1">
              {w.daily.slice(0, 5).map((d) => {
                const { Icon: DIcon } = wmoInfo(d.code)
                return (
                  <div key={d.date} className="flex flex-col items-center rounded-md bg-raised/60 py-1.5">
                    <span className="font-mono text-[9.5px] text-faint">{shortDay(d.date)}</span>
                    <DIcon size={13} className="my-1 text-fg-2" />
                    <span className="tnum font-mono text-[10.5px] text-fg">{fmtTemp(d.maxC, unit)}°</span>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default memo(Weather)
