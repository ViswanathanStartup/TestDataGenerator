import { Settings } from 'lucide-react'
import { useState } from 'react'

export default function ValidationRules({ onRulesChange }) {
  const [rules, setRules] = useState({
    emailDomain: '',
    phoneFormat: 'any',
    addressType: 'any',
    nameLength: 'any'
  })

  const handleChange = (field, value) => {
    const newRules = { ...rules, [field]: value }
    setRules(newRules)
    onRulesChange(newRules)
  }

  return (
    <div className="card">
      <div className="flex items-center gap-2 mb-4">
        <Settings className="w-5 h-5 text-primary-600" />
        <h2 className="text-lg font-semibold text-gray-900">Validation Rules</h2>
      </div>

      <div className="space-y-4">
        {/* Email Domain */}
        <div>
          <label className="block text-sm font-medium text-gray-900 mb-2">
            Email Domain (optional)
          </label>
          <input
            type="text"
            value={rules.emailDomain}
            onChange={(e) => handleChange('emailDomain', e.target.value)}
            placeholder="e.g., @company.com"
            className="input-field"
          />
          <p className="text-xs text-gray-500 mt-1">
            Generate emails with specific domain
          </p>
        </div>

        {/* Phone Format */}
        <div>
          <label className="block text-sm font-medium text-gray-900 mb-2">
            Phone Format
          </label>
          <select
            value={rules.phoneFormat}
            onChange={(e) => handleChange('phoneFormat', e.target.value)}
            className="select-field"
          >
            <option value="any">Any Format</option>
            <option value="us">US Format (XXX) XXX-XXXX</option>
            <option value="international">International +X XXX XXX XXXX</option>
            <option value="digits">Digits Only</option>
          </select>
        </div>

        {/* Address Type */}
        <div>
          <label className="block text-sm font-medium text-gray-900 mb-2">
            Address Type
          </label>
          <select
            value={rules.addressType}
            onChange={(e) => handleChange('addressType', e.target.value)}
            className="select-field"
          >
            <option value="any">Any Type</option>
            <option value="residential">Residential Only</option>
            <option value="business">Business Only</option>
            <option value="pobox">Include PO Boxes</option>
          </select>
        </div>

        {/* Name Length */}
        <div>
          <label className="block text-sm font-medium text-gray-900 mb-2">
            Name Length
          </label>
          <select
            value={rules.nameLength}
            onChange={(e) => handleChange('nameLength', e.target.value)}
            className="select-field"
          >
            <option value="any">Any Length</option>
            <option value="short">Short (5-15 chars)</option>
            <option value="medium">Medium (15-30 chars)</option>
            <option value="long">Long (30+ chars)</option>
          </select>
        </div>
      </div>
    </div>
  )
}
