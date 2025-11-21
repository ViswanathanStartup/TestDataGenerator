import { Globe } from 'lucide-react'

export const REGIONS = [
  { id: 'us', name: 'United States', flag: '🇺🇸' },
  { id: 'uk', name: 'United Kingdom', flag: '🇬🇧' },
  { id: 'ca', name: 'Canada', flag: '🇨🇦' },
  { id: 'au', name: 'Australia', flag: '🇦🇺' },
  { id: 'de', name: 'Germany', flag: '🇩🇪' },
  { id: 'fr', name: 'France', flag: '🇫🇷' },
  { id: 'es', name: 'Spain', flag: '🇪🇸' },
  { id: 'it', name: 'Italy', flag: '🇮🇹' },
  { id: 'jp', name: 'Japan', flag: '🇯🇵' },
  { id: 'in', name: 'India', flag: '🇮🇳' },
  { id: 'br', name: 'Brazil', flag: '🇧🇷' },
  { id: 'mx', name: 'Mexico', flag: '🇲🇽' },
  { id: 'mixed', name: 'Mixed International', flag: '🌍' }
]

export default function RegionSelector({ selectedRegion, onRegionChange }) {
  return (
    <div className="card">
      <div className="flex items-center gap-2 mb-4">
        <Globe className="w-5 h-5 text-primary-600" />
        <h2 className="text-lg font-semibold text-gray-900">Region/Locale</h2>
      </div>
      <select
        value={selectedRegion}
        onChange={(e) => onRegionChange(e.target.value)}
        className="select-field"
      >
        {REGIONS.map((region) => (
          <option key={region.id} value={region.id}>
            {region.flag} {region.name}
          </option>
        ))}
      </select>
      <p className="text-sm text-gray-600 mt-2">
        Generate data specific to this region (addresses, phone formats, names)
      </p>
    </div>
  )
}
