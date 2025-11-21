import { Copy, Check } from 'lucide-react'
import { useState } from 'react'

export default function DataTable({ data }) {
  const [copiedField, setCopiedField] = useState(null)

  if (!data || data.length === 0) return null

  const headers = Object.keys(data[0])

  const copyField = async (value, fieldKey) => {
    await navigator.clipboard.writeText(String(value))
    setCopiedField(fieldKey)
    setTimeout(() => setCopiedField(null), 1500)
  }

  return (
    <div className="overflow-x-auto">
      <table className="min-w-full divide-y divide-gray-200">
        <thead className="bg-gray-50">
          <tr>
            {headers.map((header) => (
              <th
                key={header}
                className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
              >
                {header}
              </th>
            ))}
            <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
              Actions
            </th>
          </tr>
        </thead>
        <tbody className="bg-white divide-y divide-gray-200">
          {data.map((row, rowIndex) => (
            <tr key={rowIndex} className="hover:bg-gray-50">
              {headers.map((header) => (
                <td
                  key={`${rowIndex}-${header}`}
                  className="px-4 py-3 text-sm text-gray-900 whitespace-nowrap"
                >
                  <div className="flex items-center gap-2 group">
                    <span className="truncate max-w-xs">{row[header]}</span>
                    <button
                      onClick={() => copyField(row[header], `${rowIndex}-${header}`)}
                      className="opacity-0 group-hover:opacity-100 transition-opacity p-1 hover:bg-gray-100 rounded"
                      title="Copy this field"
                    >
                      {copiedField === `${rowIndex}-${header}` ? (
                        <Check className="w-3 h-3 text-green-600" />
                      ) : (
                        <Copy className="w-3 h-3 text-gray-400" />
                      )}
                    </button>
                  </div>
                </td>
              ))}
              <td className="px-4 py-3 text-sm text-right whitespace-nowrap">
                <button
                  onClick={() => copyField(JSON.stringify(row, null, 2), `row-${rowIndex}`)}
                  className="text-primary-600 hover:text-primary-700 text-xs font-medium"
                >
                  {copiedField === `row-${rowIndex}` ? 'Copied!' : 'Copy Row'}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
