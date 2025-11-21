import { useState } from 'react'
import { Database, Shield, Copy, Check, RefreshCw, Download, Sparkles, Eye, FolderOpen, FileJson, Network, Settings, History } from 'lucide-react'
import PrivacyStatement from './components/PrivacyStatement'
import TemplateManager from './components/TemplateManager'
import RegionSelector from './components/RegionSelector'
import ValidationRules from './components/ValidationRules'
import DataTable from './components/DataTable'
import HistoryPanel from './components/HistoryPanel'
import SchemaImporter from './components/SchemaImporter'
import RelationshipBuilder from './components/RelationshipBuilder'
import { generateTestData } from './services/aiService'
import { TEST_SCENARIOS, EXPORT_FORMATS } from './constants/scenarios'
import { jsonToCsv, jsonToSql, downloadFile, formatJson } from './utils/exportUtils'
import { saveToHistory } from './utils/historyUtils'

const AI_PROVIDERS = [
  { id: 'openai', name: 'OpenAI', models: ['gpt-4o', 'gpt-4o-mini', 'gpt-4-turbo'] },
  { id: 'anthropic', name: 'Anthropic', models: ['claude-3-5-sonnet-20241022', 'claude-3-5-haiku-20241022', 'claude-3-opus-20240229'] },
  { id: 'google', name: 'Google AI', models: ['gemini-2.0-flash-exp', 'gemini-1.5-pro', 'gemini-1.5-flash'] }
]

const DATA_TYPES = [
  { id: 'names', label: 'Names', description: 'Generate realistic person names' },
  { id: 'emails', label: 'Email Addresses', description: 'Generate valid email addresses' },
  { id: 'addresses', label: 'Physical Addresses', description: 'Generate complete mailing addresses' },
  { id: 'creditCards', label: 'Credit Cards', description: 'Generate test credit card numbers (not real)' },
  { id: 'phones', label: 'Phone Numbers', description: 'Generate phone numbers' },
  { id: 'companies', label: 'Company Names', description: 'Generate business names' }
]

function App() {
  const [provider, setProvider] = useState('openai')
  const [model, setModel] = useState('gpt-4o-mini')
  const [apiKey, setApiKey] = useState('')
  const [selectedScenario, setSelectedScenario] = useState('custom')
  const [selectedDataTypes, setSelectedDataTypes] = useState(['names'])
  const [count, setCount] = useState(10)
  const [includeEdgeCases, setIncludeEdgeCases] = useState(false)
  const [exportFormat, setExportFormat] = useState('json')
  const [region, setRegion] = useState('us')
  const [validationRules, setValidationRules] = useState({})
  const [relationshipTemplate, setRelationshipTemplate] = useState(null)
  const [activeTab, setActiveTab] = useState('generate')
  const [viewMode, setViewMode] = useState('code') // 'code' or 'table'
  const [generatedData, setGeneratedData] = useState('')
  const [loading, setLoading] = useState(false)
  const [progress, setProgress] = useState({ current: 0, total: 0 })
  const [copied, setCopied] = useState(false)
  const [showPrivacy, setShowPrivacy] = useState(false)
  const [error, setError] = useState('')

  const handleProviderChange = (newProvider) => {
    setProvider(newProvider)
    const providerObj = AI_PROVIDERS.find(p => p.id === newProvider)
    setModel(providerObj.models[0])
  }

  const handleScenarioChange = (scenarioId) => {
    setSelectedScenario(scenarioId)
    const scenario = TEST_SCENARIOS.find(s => s.id === scenarioId)
    if (scenario && !scenario.isCustom) {
      setSelectedDataTypes(scenario.dataTypes)
    }
  }

  const toggleDataType = (typeId) => {
    setSelectedScenario('custom')
    setSelectedDataTypes(prev => 
      prev.includes(typeId) 
        ? prev.filter(id => id !== typeId)
        : [...prev, typeId]
    )
  }

  const handleGenerate = async () => {
    if (!apiKey.trim()) {
      setError('Please enter an API key')
      return
    }
    
    if (selectedDataTypes.length === 0) {
      setError('Please select at least one data type')
      return
    }

    setLoading(true)
    setError('')
    setGeneratedData('')
    setProgress({ current: 0, total: 0 })

    try {
      // For large datasets, batch the generation
      const batchSize = 50
      const batches = Math.ceil(count / batchSize)
      
      if (batches > 1) {
        setProgress({ current: 0, total: batches })
        let allData = []
        
        for (let i = 0; i < batches; i++) {
          const batchCount = Math.min(batchSize, count - (i * batchSize))
          const batchData = await generateTestData({
            provider,
            model,
            apiKey,
            dataTypes: selectedDataTypes,
            count: batchCount,
            includeEdgeCases,
            region,
            validationRules
          })
          
          const parsed = JSON.parse(batchData)
          allData = allData.concat(parsed)
          setProgress({ current: i + 1, total: batches })
        }
        
        setGeneratedData(JSON.stringify(allData, null, 2))
      } else {
        const data = await generateTestData({
          provider,
          model,
          apiKey,
          dataTypes: selectedDataTypes,
          count,
          includeEdgeCases,
          region,
          validationRules
        })
        setGeneratedData(data)
      }
      
      // Save to history
      saveToHistory({
        timestamp: Date.now(),
        count,
        dataTypes: selectedDataTypes,
        scenario: selectedScenario,
        region,
        includeEdgeCases,
        exportFormat,
        provider,
        model
      })
    } catch (err) {
      setError(err.message || 'Failed to generate test data. Please check your API key and try again.')
    } finally {
      setLoading(false)
      setProgress({ current: 0, total: 0 })
    }
  }

  const handleLoadTemplate = (dataTypes) => {
    setSelectedDataTypes(dataTypes)
    setSelectedScenario('custom')
  }

  const handleSchemaImport = (dataTypes) => {
    setSelectedDataTypes(dataTypes)
    setSelectedScenario('custom')
  }

  const handleRegenerateFromHistory = (historyItem) => {
    setCount(historyItem.count)
    setSelectedDataTypes(historyItem.dataTypes)
    setSelectedScenario(historyItem.scenario)
    setRegion(historyItem.region)
    setIncludeEdgeCases(historyItem.includeEdgeCases)
    setExportFormat(historyItem.exportFormat)
    setProvider(historyItem.provider)
    setModel(historyItem.model)
    
    // Scroll to top to see the settings
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleCopy = async () => {
    const formattedData = getFormattedData()
    await navigator.clipboard.writeText(formattedData)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const handleDownload = () => {
    const formattedData = getFormattedData()
    const format = EXPORT_FORMATS.find(f => f.id === exportFormat)
    const filename = `test-data-${Date.now()}.${format.extension}`
    downloadFile(formattedData, filename, format.contentType)
  }

  const getFormattedData = () => {
    if (!generatedData) return ''
    
    try {
      switch (exportFormat) {
        case 'csv':
          return jsonToCsv(generatedData)
        case 'sql':
          return jsonToSql(generatedData, 'test_data')
        case 'json':
        default:
          return formatJson(generatedData)
      }
    } catch (error) {
      console.error('Format error:', error)
      return generatedData
    }
  }

  const displayData = generatedData ? getFormattedData() : ''

  const currentProvider = AI_PROVIDERS.find(p => p.id === provider)

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Database className="w-8 h-8 text-primary-600" />
              <h1 className="text-2xl font-bold text-gray-900">Test Data Generator</h1>
            </div>
            <button
              onClick={() => setShowPrivacy(true)}
              className="flex items-center gap-2 text-sm text-gray-600 hover:text-primary-600 transition-colors"
            >
              <Shield className="w-4 h-4" />
              Privacy Policy
            </button>
          </div>
          <p className="mt-2 text-gray-600">Generate realistic test data using AI for your development and QA needs</p>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid lg:grid-cols-4 gap-6">
          {/* Left Sidebar - Configuration */}
          <div className="lg:col-span-1 space-y-4">
            {/* AI Provider Selection */}
            <div className="card">
              <h2 className="text-sm font-semibold text-gray-900 mb-3">AI Provider</h2>
              <div className="space-y-2">
                {AI_PROVIDERS.map((p) => (
                  <label
                    key={p.id}
                    className={`flex items-center p-2 rounded-lg border-2 cursor-pointer transition-all ${
                      provider === p.id
                        ? 'border-primary-500 bg-primary-50'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <input
                      type="radio"
                      name="provider"
                      value={p.id}
                      checked={provider === p.id}
                      onChange={(e) => handleProviderChange(e.target.value)}
                      className="w-4 h-4 text-primary-600 focus:ring-primary-500"
                    />
                    <span className="ml-2 text-sm font-medium text-gray-900">{p.name}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Model Selection */}
            <div className="card">
              <label className="block text-sm font-semibold text-gray-900 mb-3">
                Model
              </label>
              <select
                value={model}
                onChange={(e) => setModel(e.target.value)}
                className="select-field text-sm"
              >
                {currentProvider.models.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>

            {/* API Key Input */}
            <div className="card">
              <label className="block text-sm font-semibold text-gray-900 mb-2">
                API Key
              </label>
              <input
                type="password"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder={`Enter API key`}
                className="input-field text-sm"
              />
            </div>

            {/* Count Input */}
            <div className="card">
              <label className="block text-sm font-semibold text-gray-900 mb-3">
                Records
              </label>
              <input
                type="number"
                min="1"
                max="5000"
                value={count}
                onChange={(e) => setCount(parseInt(e.target.value) || 1)}
                className="input-field text-sm"
              />
            </div>

            {/* Test Scenarios */}
            <div className="card">
              <label className="block text-sm font-semibold text-gray-900 mb-3">
                Scenario
              </label>
              <select
                value={selectedScenario}
                onChange={(e) => handleScenarioChange(e.target.value)}
                className="select-field text-sm"
              >
                {TEST_SCENARIOS.map((scenario) => (
                  <option key={scenario.id} value={scenario.id}>
                    {scenario.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Region Selector */}
            <div className="card">
              <label className="block text-sm font-semibold text-gray-900 mb-3">
                Region
              </label>
              <select
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                className="select-field text-sm"
              >
                {[
                  { id: 'us', name: '🇺🇸 US' },
                  { id: 'uk', name: '🇬🇧 UK' },
                  { id: 'ca', name: '🇨🇦 Canada' },
                  { id: 'au', name: '🇦🇺 Australia' },
                  { id: 'mixed', name: '🌍 Mixed' }
                ].map((r) => (
                  <option key={r.id} value={r.id}>{r.name}</option>
                ))}
              </select>
            </div>

            {/* Quick Options */}
            <div className="card">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeEdgeCases}
                  onChange={(e) => setIncludeEdgeCases(e.target.checked)}
                  className="w-4 h-4 text-primary-600 rounded focus:ring-primary-500"
                />
                <span className="text-sm text-gray-900">Edge Cases</span>
              </label>
            </div>

            {/* Export Format */}
            <div className="card">
              <label className="block text-sm font-semibold text-gray-900 mb-3">
                Format
              </label>
              <select
                value={exportFormat}
                onChange={(e) => setExportFormat(e.target.value)}
                className="select-field text-sm"
              >
                {EXPORT_FORMATS.map((format) => (
                  <option key={format.id} value={format.id}>
                    {format.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Main Content Area - Tabbed Interface */}
          <div className="lg:col-span-3 space-y-4">
            {/* Tabs */}
            <div className="card">
              <div className="flex gap-2 border-b border-gray-200 -mb-4 pb-0">
                {[
                  { id: 'generate', label: 'Generate', icon: Database },
                  { id: 'templates', label: 'Templates', icon: FolderOpen },
                  { id: 'schema', label: 'Schema Import', icon: FileJson },
                  { id: 'relationships', label: 'Relationships', icon: Network },
                  { id: 'validation', label: 'Rules', icon: Settings },
                  { id: 'history', label: 'History', icon: History }
                ].map((tab) => {
                  const Icon = tab.icon
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      className={`flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium transition-all border-b-2 ${
                        activeTab === tab.id
                          ? 'border-primary-600 text-primary-600'
                          : 'border-transparent text-gray-600 hover:text-gray-900 hover:border-gray-300'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      {tab.label}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Tab Content */}
            <div className="min-h-[500px]">
              {activeTab === 'generate' && (
                <div className="space-y-4">
            {/* AI Provider Selection */}
            <div className="card">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">AI Provider</h2>
              <div className="space-y-3">
                {AI_PROVIDERS.map((p) => (
                  <label
                    key={p.id}
                    className={`flex items-center p-3 rounded-lg border-2 cursor-pointer transition-all ${
                      provider === p.id
                        ? 'border-primary-500 bg-primary-50'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <input
                      type="radio"
                      name="provider"
                      value={p.id}
                      checked={provider === p.id}
                      onChange={(e) => handleProviderChange(e.target.value)}
                      className="w-4 h-4 text-primary-600 focus:ring-primary-500"
                    />
                    <span className="ml-3 font-medium text-gray-900">{p.name}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Model Selection */}
            <div className="card">
              <label className="block text-lg font-semibold text-gray-900 mb-4">
                Model
              </label>
              <select
                value={model}
                onChange={(e) => setModel(e.target.value)}
                className="select-field"
              >
                {currentProvider.models.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>

            {/* API Key Input */}
            <div className="card">
              <label className="block text-lg font-semibold text-gray-900 mb-2">
                API Key
              </label>
              <p className="text-sm text-gray-600 mb-4">
                Your API key is never stored and only used for this session.
              </p>
              <input
                type="password"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder={`Enter your ${currentProvider.name} API key`}
                className="input-field"
              />
            </div>

            {/* Count Input */}
            <div className="card">
              <label className="block text-lg font-semibold text-gray-900 mb-4">
                Number of Items
              </label>
              <input
                type="number"
                min="1"
                max="5000"
                value={count}
                onChange={(e) => setCount(parseInt(e.target.value) || 1)}
                className="input-field"
              />
              <p className="text-xs text-gray-500 mt-2">
                💡 For 100+ items, generation will be batched with progress indicator
              </p>
            </div>

            {/* Region Selector */}
            <RegionSelector 
              selectedRegion={region}
              onRegionChange={setRegion}
            />

            {/* Test Scenarios */}
            <div className="card">
              <div className="flex items-center gap-2 mb-4">
                <Sparkles className="w-5 h-5 text-primary-600" />
                <h2 className="text-lg font-semibold text-gray-900">Test Scenarios</h2>
              </div>
              <select
                value={selectedScenario}
                onChange={(e) => handleScenarioChange(e.target.value)}
                className="select-field"
              >
                {TEST_SCENARIOS.map((scenario) => (
                  <option key={scenario.id} value={scenario.id}>
                    {scenario.name}
                  </option>
                ))}
              </select>
              <p className="text-xs text-gray-500 mt-2">
                {TEST_SCENARIOS.find(s => s.id === selectedScenario)?.description}
              </p>
            </div>

            {/* Template Manager */}
            <TemplateManager
              selectedDataTypes={selectedDataTypes}
              onLoadTemplate={handleLoadTemplate}
            />
          </div>

          {/* Data Types and Results Panel */}
          <div className="lg:col-span-2 space-y-6">
            {/* Validation Rules */}
            <ValidationRules onRulesChange={setValidationRules} />

            {/* Data Types Selection */}
            <div className="card">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Data Types</h2>
              <div className="grid sm:grid-cols-2 gap-3">
                {DATA_TYPES.map((type) => (
                  <label
                    key={type.id}
                    className={`flex items-start p-4 rounded-lg border-2 cursor-pointer transition-all ${
                      selectedDataTypes.includes(type.id)
                        ? 'border-primary-500 bg-primary-50'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={selectedDataTypes.includes(type.id)}
                      onChange={() => toggleDataType(type.id)}
                      className="mt-1 w-4 h-4 text-primary-600 rounded focus:ring-primary-500"
                    />
                    <div className="ml-3">
                      <div className="font-medium text-gray-900">{type.label}</div>
                      <div className="text-sm text-gray-600">{type.description}</div>
                    </div>
                  </label>
                ))}
              </div>
            </div>

            {/* Relationship Builder */}
            <RelationshipBuilder onRelationshipChange={setRelationshipTemplate} />

            {/* Schema Importer */}
            <SchemaImporter onSchemaImport={handleSchemaImport} />

            {/* Advanced Options */}
            <div className="card">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Advanced Options</h2>
              
              {/* Edge Cases Toggle */}
              <label className="flex items-start p-4 rounded-lg border-2 cursor-pointer transition-all hover:border-gray-300 mb-4">
                <input
                  type="checkbox"
                  checked={includeEdgeCases}
                  onChange={(e) => setIncludeEdgeCases(e.target.checked)}
                  className="mt-1 w-4 h-4 text-primary-600 rounded focus:ring-primary-500"
                />
                <div className="ml-3">
                  <div className="font-medium text-gray-900">Include Edge Cases</div>
                  <div className="text-sm text-gray-600">
                    Add special characters, unicode, emojis, boundary values, and international variations for comprehensive testing
                  </div>
                </div>
              </label>

              {/* Export Format */}
              <div>
                <label className="block text-sm font-medium text-gray-900 mb-2">
                  Export Format
                </label>
                <select
                  value={exportFormat}
                  onChange={(e) => setExportFormat(e.target.value)}
                  className="select-field"
                >
                  {EXPORT_FORMATS.map((format) => (
                    <option key={format.id} value={format.id}>
                      {format.name} - {format.description}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Generate Button */}
            <div className="flex justify-center">
              <button
                onClick={handleGenerate}
                disabled={loading || !apiKey}
                className="btn-primary flex items-center gap-2 text-lg px-8 py-3"
              >
                {loading ? (
                  <>
                    <RefreshCw className="w-5 h-5 animate-spin" />
                    {progress.total > 0 
                      ? `Generating... (${progress.current}/${progress.total} batches)`
                      : 'Generating...'
                    }
                  </>
                ) : (
                  <>
                    <Database className="w-5 h-5" />
                    Generate Test Data
                  </>
                )}
              </button>
            </div>

            {/* Progress Bar */}
            {loading && progress.total > 0 && (
              <div className="card">
                <div className="mb-2 flex justify-between text-sm">
                  <span className="text-gray-600">Batch Progress</span>
                  <span className="font-medium text-gray-900">
                    {Math.round((progress.current / progress.total) * 100)}%
                  </span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2.5">
                  <div
                    className="bg-primary-600 h-2.5 rounded-full transition-all duration-300"
                    style={{ width: `${(progress.current / progress.total) * 100}%` }}
                  ></div>
                </div>
                <p className="text-xs text-gray-500 mt-2">
                  Generating {count} records in batches of 50...
                </p>
              </div>
            )}

            {/* History Panel */}
            <HistoryPanel onRegenerate={handleRegenerateFromHistory} />

            {/* Error Message */}
            {error && (
              <div className="card bg-red-50 border-red-200">
                <p className="text-red-800">{error}</p>
              </div>
            )}

            {/* Generated Data Display */}
            {generatedData && (
              <div className="card">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <h2 className="text-lg font-semibold text-gray-900">Generated Data ({exportFormat.toUpperCase()})</h2>
                    {exportFormat === 'json' && (
                      <div className="flex gap-1 bg-gray-100 rounded-lg p-1">
                        <button
                          onClick={() => setViewMode('code')}
                          className={`px-3 py-1 text-sm rounded transition-all ${
                            viewMode === 'code' 
                              ? 'bg-white shadow-sm font-medium' 
                              : 'text-gray-600 hover:text-gray-900'
                          }`}
                        >
                          Code
                        </button>
                        <button
                          onClick={() => setViewMode('table')}
                          className={`px-3 py-1 text-sm rounded transition-all flex items-center gap-1 ${
                            viewMode === 'table' 
                              ? 'bg-white shadow-sm font-medium' 
                              : 'text-gray-600 hover:text-gray-900'
                          }`}
                        >
                          <Eye className="w-3 h-3" />
                          Table
                        </button>
                      </div>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={handleDownload}
                      className="btn-secondary flex items-center gap-2"
                    >
                      <Download className="w-4 h-4" />
                      Download
                    </button>
                    <button
                      onClick={handleCopy}
                      className="btn-secondary flex items-center gap-2"
                    >
                      {copied ? (
                        <>
                          <Check className="w-4 h-4" />
                          Copied!
                        </>
                      ) : (
                        <>
                          <Copy className="w-4 h-4" />
                          Copy
                        </>
                      )}
                    </button>
                  </div>
                </div>
                
                {viewMode === 'table' && exportFormat === 'json' ? (
                  <div className="border border-gray-200 rounded-lg overflow-hidden">
                    <DataTable data={JSON.parse(generatedData)} />
                  </div>
                ) : (
                  <pre className="bg-gray-50 rounded-lg p-4 overflow-x-auto text-sm font-mono border border-gray-200 max-h-96 overflow-y-auto">
                    {displayData}
                  </pre>
                )}
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-gray-200 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <p className="text-center text-sm text-gray-600">
            Built for developers and QA professionals. All data is generated using AI and is not real.
          </p>
          <p className="text-center text-sm text-gray-500 mt-2">
            © 2025 <a href="https://www.ainternals.com" target="_blank" rel="noopener noreferrer" className="text-primary-600 hover:text-primary-700 hover:underline">ainternals.com</a>
          </p>
        </div>
      </footer>

      {/* Privacy Modal */}
      {showPrivacy && <PrivacyStatement onClose={() => setShowPrivacy(false)} />}
    </div>
  )
}

export default App
