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
  { id: 'openai', name: 'OpenAI', models: ['gpt-5', 'gpt-4o', 'gpt-4o-mini', 'o1-preview', 'o1-mini'] },
  { id: 'anthropic', name: 'Anthropic', models: ['claude-sonnet-4.5', 'claude-haiku-4.5', 'claude-3-5-sonnet-20241022', 'claude-3-5-haiku-20241022'] },
  { id: 'google', name: 'Google AI', models: ['gemini-2.5-pro', 'gemini-2.5', 'gemini-2.0-flash-exp', 'gemini-exp-1121', 'gemini-1.5-pro'] }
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
    } catch (err) {
      return generatedData
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50">
      {/* Header */}
      <header className="bg-white shadow-md border-b-4 border-indigo-500">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Database className="w-10 h-10 text-indigo-600" />
              <h1 className="text-3xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
                AI Test Data Generator
              </h1>
            </div>
            <button
              onClick={() => setShowPrivacy(true)}
              className="flex items-center gap-2 px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
            >
              <Shield className="w-5 h-5" />
              <span className="font-medium">Privacy</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Left Sidebar - Controls */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-xl shadow-lg p-6 space-y-6">
              {/* AI Provider Selection */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-3">
                  AI Provider
                </label>
                <div className="space-y-2">
                  {AI_PROVIDERS.map(p => (
                    <label key={p.id} className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="radio"
                        name="provider"
                        value={p.id}
                        checked={provider === p.id}
                        onChange={(e) => handleProviderChange(e.target.value)}
                        className="w-4 h-4 text-indigo-600"
                      />
                      <span className="text-sm">{p.name}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Model Selection */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Model
                </label>
                <select
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-sm"
                >
                  {AI_PROVIDERS.find(p => p.id === provider)?.models.map(m => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
              </div>

              {/* API Key Input */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  API Key
                </label>
                <input
                  type="password"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder="Enter your API key"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-sm"
                />
              </div>

              {/* Record Count */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Records
                </label>
                <input
                  type="number"
                  min="1"
                  max="1000"
                  value={count}
                  onChange={(e) => setCount(parseInt(e.target.value))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-sm"
                />
              </div>

              {/* Region Selector */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Region
                </label>
                <RegionSelector value={region} onChange={setRegion} />
              </div>

              {/* Scenario Selection */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Scenario
                </label>
                <select
                  value={selectedScenario}
                  onChange={(e) => handleScenarioChange(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-sm"
                >
                  {TEST_SCENARIOS.map(scenario => (
                    <option key={scenario.id} value={scenario.id}>
                      {scenario.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Edge Cases Checkbox */}
              <div>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeEdgeCases}
                    onChange={(e) => setIncludeEdgeCases(e.target.checked)}
                    className="w-4 h-4 text-indigo-600 rounded"
                  />
                  <span className="text-sm font-medium text-gray-700">Include Edge Cases</span>
                </label>
              </div>

              {/* Export Format */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Export Format
                </label>
                <select
                  value={exportFormat}
                  onChange={(e) => setExportFormat(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-sm"
                >
                  {EXPORT_FORMATS.map(format => (
                    <option key={format.id} value={format.id}>
                      {format.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Main Content Area */}
          <div className="lg:col-span-3">
            <div className="bg-white rounded-xl shadow-lg overflow-hidden">
              {/* Tab Navigation */}
              <div className="border-b border-gray-200">
                <nav className="flex flex-wrap gap-2 px-6 py-4">
                  <button
                    onClick={() => setActiveTab('generate')}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors ${
                      activeTab === 'generate'
                        ? 'bg-indigo-100 text-indigo-700'
                        : 'text-gray-600 hover:bg-gray-100'
                    }`}
                  >
                    <Sparkles className="w-4 h-4" />
                    Generate
                  </button>
                  <button
                    onClick={() => setActiveTab('templates')}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors ${
                      activeTab === 'templates'
                        ? 'bg-indigo-100 text-indigo-700'
                        : 'text-gray-600 hover:bg-gray-100'
                    }`}
                  >
                    <FolderOpen className="w-4 h-4" />
                    Templates
                  </button>
                  <button
                    onClick={() => setActiveTab('schema')}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors ${
                      activeTab === 'schema'
                        ? 'bg-indigo-100 text-indigo-700'
                        : 'text-gray-600 hover:bg-gray-100'
                    }`}
                  >
                    <FileJson className="w-4 h-4" />
                    Schema Import
                  </button>
                  <button
                    onClick={() => setActiveTab('relationships')}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors ${
                      activeTab === 'relationships'
                        ? 'bg-indigo-100 text-indigo-700'
                        : 'text-gray-600 hover:bg-gray-100'
                    }`}
                  >
                    <Network className="w-4 h-4" />
                    Relationships
                  </button>
                  <button
                    onClick={() => setActiveTab('validation')}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors ${
                      activeTab === 'validation'
                        ? 'bg-indigo-100 text-indigo-700'
                        : 'text-gray-600 hover:bg-gray-100'
                    }`}
                  >
                    <Settings className="w-4 h-4" />
                    Validation
                  </button>
                  <button
                    onClick={() => setActiveTab('history')}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors ${
                      activeTab === 'history'
                        ? 'bg-indigo-100 text-indigo-700'
                        : 'text-gray-600 hover:bg-gray-100'
                    }`}
                  >
                    <History className="w-4 h-4" />
                    History
                  </button>
                </nav>
              </div>

              {/* Tab Content */}
              <div className="p-6">
                {/* Generate Tab */}
                {activeTab === 'generate' && (
                  <div className="space-y-6">
                    {/* Data Types Selection */}
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900 mb-4">
                        Select Data Types
                      </h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {DATA_TYPES.map(type => (
                          <label
                            key={type.id}
                            className={`flex items-start gap-3 p-4 border-2 rounded-lg cursor-pointer transition-all ${
                              selectedDataTypes.includes(type.id)
                                ? 'border-indigo-500 bg-indigo-50'
                                : 'border-gray-200 hover:border-gray-300'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={selectedDataTypes.includes(type.id)}
                              onChange={() => toggleDataType(type.id)}
                              className="mt-1 w-4 h-4 text-indigo-600 rounded"
                            />
                            <div className="flex-1">
                              <div className="font-medium text-gray-900">{type.label}</div>
                              <div className="text-sm text-gray-600">{type.description}</div>
                            </div>
                          </label>
                        ))}
                      </div>
                    </div>

                    {/* Generate Button */}
                    <button
                      onClick={handleGenerate}
                      disabled={loading}
                      className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-semibold rounded-lg hover:from-indigo-700 hover:to-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg"
                    >
                      {loading ? (
                        <>
                          <RefreshCw className="w-5 h-5 animate-spin" />
                          Generating...
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-5 h-5" />
                          Generate Test Data
                        </>
                      )}
                    </button>

                    {/* Progress Bar */}
                    {progress.total > 0 && (
                      <div className="space-y-2">
                        <div className="flex justify-between text-sm text-gray-600">
                          <span>Processing batch {progress.current} of {progress.total}</span>
                          <span>{Math.round((progress.current / progress.total) * 100)}%</span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2">
                          <div
                            className="bg-indigo-600 h-2 rounded-full transition-all duration-300"
                            style={{ width: `${(progress.current / progress.total) * 100}%` }}
                          ></div>
                        </div>
                      </div>
                    )}

                    {/* Error Display */}
                    {error && (
                      <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                        <p className="text-red-700">{error}</p>
                      </div>
                    )}

                    {/* Results Display */}
                    {generatedData && (
                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                          <h3 className="text-lg font-semibold text-gray-900">Generated Data</h3>
                          <div className="flex gap-2">
                            <button
                              onClick={() => setViewMode(viewMode === 'code' ? 'table' : 'code')}
                              className="flex items-center gap-2 px-3 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors text-sm"
                            >
                              <Eye className="w-4 h-4" />
                              {viewMode === 'code' ? 'Table View' : 'Code View'}
                            </button>
                            <button
                              onClick={handleCopy}
                              className="flex items-center gap-2 px-3 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors text-sm"
                            >
                              {copied ? (
                                <>
                                  <Check className="w-4 h-4 text-green-600" />
                                  Copied!
                                </>
                              ) : (
                                <>
                                  <Copy className="w-4 h-4" />
                                  Copy
                                </>
                              )}
                            </button>
                            <button
                              onClick={handleDownload}
                              className="flex items-center gap-2 px-3 py-2 bg-indigo-600 text-white hover:bg-indigo-700 rounded-lg transition-colors text-sm"
                            >
                              <Download className="w-4 h-4" />
                              Download
                            </button>
                          </div>
                        </div>

                        {viewMode === 'code' ? (
                          <div className="bg-gray-900 rounded-lg p-4 overflow-x-auto">
                            <pre className="text-gray-100 text-sm">
                              <code>{getFormattedData()}</code>
                            </pre>
                          </div>
                        ) : (
                          <DataTable data={generatedData} />
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* Templates Tab */}
                {activeTab === 'templates' && (
                  <TemplateManager onLoadTemplate={handleLoadTemplate} />
                )}

                {/* Schema Import Tab */}
                {activeTab === 'schema' && (
                  <SchemaImporter onImport={handleSchemaImport} />
                )}

                {/* Relationships Tab */}
                {activeTab === 'relationships' && (
                  <RelationshipBuilder
                    onTemplateChange={setRelationshipTemplate}
                  />
                )}

                {/* Validation Tab */}
                {activeTab === 'validation' && (
                  <ValidationRules
                    rules={validationRules}
                    onChange={setValidationRules}
                  />
                )}

                {/* History Tab */}
                {activeTab === 'history' && (
                  <HistoryPanel onRegenerate={handleRegenerateFromHistory} />
                )}
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-gray-200 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <p className="text-center text-gray-600 text-sm">
            © 2025 <a href="https://www.ainternals.com" target="_blank" rel="noopener noreferrer" className="text-indigo-600 hover:text-indigo-700 hover:underline">ainternals.com</a>
          </p>
        </div>
      </footer>

      {/* Privacy Modal */}
      {showPrivacy && <PrivacyStatement onClose={() => setShowPrivacy(false)} />}
    </div>
  )
}

export default App
