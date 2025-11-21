import { Upload, FileJson, FileCode } from 'lucide-react'
import { useState } from 'react'

export default function SchemaImporter({ onSchemaImport }) {
  const [schemaText, setSchemaText] = useState('')
  const [error, setError] = useState('')

  const handleFileUpload = (event) => {
    const file = event.target.files[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = (e) => {
      try {
        const content = e.target.result
        const json = JSON.parse(content)
        processSchema(json)
      } catch (err) {
        setError('Invalid JSON file. Please upload a valid JSON Schema or OpenAPI spec.')
      }
    }
    reader.readAsText(file)
  }

  const handleTextSubmit = () => {
    try {
      const json = JSON.parse(schemaText)
      processSchema(json)
    } catch (err) {
      setError('Invalid JSON. Please check your schema format.')
    }
  }

  const processSchema = (schema) => {
    setError('')
    
    // Detect schema type
    let dataTypes = []
    
    // OpenAPI/Swagger detection
    if (schema.openapi || schema.swagger) {
      dataTypes = extractFromOpenAPI(schema)
    }
    // JSON Schema detection
    else if (schema.type || schema.properties) {
      dataTypes = extractFromJSONSchema(schema)
    }
    // Simple object structure
    else {
      dataTypes = extractFromObject(schema)
    }

    if (dataTypes.length === 0) {
      setError('Could not extract data types from schema. Please check the format.')
      return
    }

    onSchemaImport(dataTypes)
    setSchemaText('')
  }

  const extractFromOpenAPI = (spec) => {
    const types = new Set()
    
    // Look for schemas in components
    if (spec.components?.schemas) {
      Object.values(spec.components.schemas).forEach(schema => {
        if (schema.properties) {
          Object.keys(schema.properties).forEach(prop => {
            types.add(mapFieldToDataType(prop))
          })
        }
      })
    }

    // Look in paths
    if (spec.paths) {
      Object.values(spec.paths).forEach(path => {
        Object.values(path).forEach(operation => {
          if (operation.requestBody?.content?.['application/json']?.schema?.properties) {
            Object.keys(operation.requestBody.content['application/json'].schema.properties).forEach(prop => {
              types.add(mapFieldToDataType(prop))
            })
          }
        })
      })
    }

    return Array.from(types).filter(Boolean)
  }

  const extractFromJSONSchema = (schema) => {
    const types = new Set()
    
    if (schema.properties) {
      Object.keys(schema.properties).forEach(prop => {
        types.add(mapFieldToDataType(prop))
      })
    }

    return Array.from(types).filter(Boolean)
  }

  const extractFromObject = (obj) => {
    const types = new Set()
    
    const firstItem = Array.isArray(obj) ? obj[0] : obj
    if (firstItem && typeof firstItem === 'object') {
      Object.keys(firstItem).forEach(key => {
        types.add(mapFieldToDataType(key))
      })
    }

    return Array.from(types).filter(Boolean)
  }

  const mapFieldToDataType = (fieldName) => {
    const lower = fieldName.toLowerCase()
    
    if (lower.includes('name') || lower.includes('firstname') || lower.includes('lastname') || lower.includes('fullname')) {
      return 'names'
    }
    if (lower.includes('email') || lower.includes('mail')) {
      return 'emails'
    }
    if (lower.includes('address') || lower.includes('street') || lower.includes('city') || lower.includes('zip')) {
      return 'addresses'
    }
    if (lower.includes('phone') || lower.includes('mobile') || lower.includes('tel')) {
      return 'phones'
    }
    if (lower.includes('card') || lower.includes('credit') || lower.includes('payment')) {
      return 'creditCards'
    }
    if (lower.includes('company') || lower.includes('organization') || lower.includes('business')) {
      return 'companies'
    }
    
    return null
  }

  return (
    <div className="card">
      <div className="flex items-center gap-2 mb-4">
        <FileJson className="w-5 h-5 text-primary-600" />
        <h2 className="text-lg font-semibold text-gray-900">Schema Import</h2>
      </div>

      <p className="text-sm text-gray-600 mb-4">
        Upload or paste a JSON Schema, OpenAPI spec, or sample JSON to auto-detect data types
      </p>

      {/* File Upload */}
      <div className="mb-4">
        <label className="block">
          <div className="flex items-center justify-center w-full px-4 py-6 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:border-primary-400 transition-colors">
            <div className="text-center">
              <Upload className="w-8 h-8 text-gray-400 mx-auto mb-2" />
              <span className="text-sm text-gray-600">
                Click to upload JSON Schema or OpenAPI spec
              </span>
              <p className="text-xs text-gray-500 mt-1">
                .json files only
              </p>
            </div>
          </div>
          <input
            type="file"
            accept=".json"
            onChange={handleFileUpload}
            className="hidden"
          />
        </label>
      </div>

      {/* Text Input */}
      <div className="relative">
        <div className="flex items-center gap-2 mb-2">
          <FileCode className="w-4 h-4 text-gray-500" />
          <span className="text-sm font-medium text-gray-700">Or paste JSON</span>
        </div>
        <textarea
          value={schemaText}
          onChange={(e) => setSchemaText(e.target.value)}
          placeholder='{"name": "string", "email": "string", "address": "string"}'
          className="input-field font-mono text-sm h-32 resize-none"
        />
        <button
          onClick={handleTextSubmit}
          disabled={!schemaText.trim()}
          className="btn-primary mt-2 w-full"
        >
          Import Schema
        </button>
      </div>

      {error && (
        <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-sm text-red-800">{error}</p>
        </div>
      )}

      {/* Example Schemas */}
      <details className="mt-4">
        <summary className="text-sm text-primary-600 cursor-pointer hover:text-primary-700">
          Show example schemas
        </summary>
        <div className="mt-2 space-y-2 text-xs">
          <div className="p-2 bg-gray-50 rounded">
            <div className="font-medium text-gray-700 mb-1">JSON Schema:</div>
            <pre className="text-gray-600 overflow-x-auto">
{`{
  "type": "object",
  "properties": {
    "name": {"type": "string"},
    "email": {"type": "string"},
    "phone": {"type": "string"}
  }
}`}
            </pre>
          </div>
          <div className="p-2 bg-gray-50 rounded">
            <div className="font-medium text-gray-700 mb-1">Simple JSON:</div>
            <pre className="text-gray-600 overflow-x-auto">
{`{
  "name": "John Doe",
  "email": "john@example.com",
  "company": "Acme Corp"
}`}
            </pre>
          </div>
        </div>
      </details>
    </div>
  )
}
