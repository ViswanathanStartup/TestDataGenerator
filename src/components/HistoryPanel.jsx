import { History, Trash2, RefreshCw, Clock } from 'lucide-react'
import { useState, useEffect } from 'react'
import { getHistory, clearHistory, deleteHistoryItem } from '../utils/historyUtils'

export default function HistoryPanel({ onRegenerate }) {
  const [history, setHistory] = useState([])
  const [showConfirm, setShowConfirm] = useState(false)

  useEffect(() => {
    loadHistory()
  }, [])

  const loadHistory = () => {
    setHistory(getHistory())
  }

  const handleClearAll = () => {
    clearHistory()
    setHistory([])
    setShowConfirm(false)
  }

  const handleDelete = (id) => {
    deleteHistoryItem(id)
    loadHistory()
  }

  const handleRegenerate = (item) => {
    onRegenerate(item)
  }

  const formatDate = (timestamp) => {
    const date = new Date(timestamp)
    const now = new Date()
    const diff = now - date
    const minutes = Math.floor(diff / 60000)
    const hours = Math.floor(diff / 3600000)
    const days = Math.floor(diff / 86400000)

    if (minutes < 1) return 'Just now'
    if (minutes < 60) return `${minutes}m ago`
    if (hours < 24) return `${hours}h ago`
    if (days < 7) return `${days}d ago`
    return date.toLocaleDateString()
  }

  return (
    <div className="card">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <History className="w-5 h-5 text-primary-600" />
          <h2 className="text-lg font-semibold text-gray-900">Generation History</h2>
        </div>
        {history.length > 0 && (
          <button
            onClick={() => setShowConfirm(true)}
            className="text-sm text-red-600 hover:text-red-700 flex items-center gap-1"
          >
            <Trash2 className="w-3 h-3" />
            Clear All
          </button>
        )}
      </div>

      {showConfirm && (
        <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-sm text-red-800 mb-3">
            Are you sure you want to clear all history? This cannot be undone.
          </p>
          <div className="flex gap-2">
            <button onClick={handleClearAll} className="btn-primary bg-red-600 hover:bg-red-700">
              Yes, Clear All
            </button>
            <button onClick={() => setShowConfirm(false)} className="btn-secondary">
              Cancel
            </button>
          </div>
        </div>
      )}

      {history.length === 0 ? (
        <div className="text-center py-8">
          <Clock className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <p className="text-sm text-gray-500">No generation history yet</p>
          <p className="text-xs text-gray-400 mt-1">Your last 10 generations will appear here</p>
        </div>
      ) : (
        <div className="space-y-2 max-h-96 overflow-y-auto">
          {history.map((item) => (
            <div
              key={item.id}
              className="flex items-start justify-between p-3 rounded-lg border border-gray-200 hover:border-primary-300 transition-all"
            >
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-medium text-gray-900">
                    {item.count} {item.dataTypes.join(', ')}
                  </span>
                  <span className="text-xs text-gray-500">• {formatDate(item.timestamp)}</span>
                </div>
                <div className="text-xs text-gray-600 space-y-0.5">
                  <div>Scenario: {item.scenario || 'Custom'}</div>
                  <div>Region: {item.region?.toUpperCase() || 'US'} • Format: {item.exportFormat?.toUpperCase() || 'JSON'}</div>
                  <div>Provider: {item.provider} ({item.model})</div>
                  {item.includeEdgeCases && (
                    <div className="text-primary-600">✓ Edge cases included</div>
                  )}
                </div>
              </div>
              <div className="flex gap-2 ml-3">
                <button
                  onClick={() => handleRegenerate(item)}
                  className="text-primary-600 hover:text-primary-700 p-1.5 hover:bg-primary-50 rounded"
                  title="Regenerate with same settings"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
                <button
                  onClick={() => handleDelete(item.id)}
                  className="text-red-600 hover:text-red-700 p-1.5 hover:bg-red-50 rounded"
                  title="Delete from history"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
