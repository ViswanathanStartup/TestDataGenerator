import { Save, Trash2, FolderOpen } from 'lucide-react'
import { useState, useEffect } from 'react'

const STORAGE_KEY = 'test-data-templates'

export default function TemplateManager({ selectedDataTypes, onLoadTemplate }) {
  const [templates, setTemplates] = useState([])
  const [templateName, setTemplateName] = useState('')
  const [showSave, setShowSave] = useState(false)

  useEffect(() => {
    loadTemplates()
  }, [])

  const loadTemplates = () => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      if (saved) {
        setTemplates(JSON.parse(saved))
      }
    } catch (error) {
      console.error('Failed to load templates:', error)
    }
  }

  const saveTemplate = () => {
    if (!templateName.trim() || selectedDataTypes.length === 0) return

    const newTemplate = {
      id: Date.now().toString(),
      name: templateName.trim(),
      dataTypes: selectedDataTypes,
      createdAt: new Date().toISOString()
    }

    const updatedTemplates = [...templates, newTemplate]
    setTemplates(updatedTemplates)
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedTemplates))
    setTemplateName('')
    setShowSave(false)
  }

  const deleteTemplate = (id) => {
    const updatedTemplates = templates.filter(t => t.id !== id)
    setTemplates(updatedTemplates)
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedTemplates))
  }

  const loadTemplate = (template) => {
    onLoadTemplate(template.dataTypes)
  }

  return (
    <div className="card">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <FolderOpen className="w-5 h-5 text-primary-600" />
          <h2 className="text-lg font-semibold text-gray-900">My Templates</h2>
        </div>
        <button
          onClick={() => setShowSave(!showSave)}
          className="btn-secondary text-sm px-3 py-1.5 flex items-center gap-1"
        >
          <Save className="w-4 h-4" />
          Save Current
        </button>
      </div>

      {showSave && (
        <div className="mb-4 p-4 bg-primary-50 rounded-lg border border-primary-200">
          <label className="block text-sm font-medium text-gray-900 mb-2">
            Template Name
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={templateName}
              onChange={(e) => setTemplateName(e.target.value)}
              placeholder="e.g., My Custom Template"
              className="input-field flex-1"
              onKeyPress={(e) => e.key === 'Enter' && saveTemplate()}
            />
            <button
              onClick={saveTemplate}
              disabled={!templateName.trim() || selectedDataTypes.length === 0}
              className="btn-primary"
            >
              Save
            </button>
            <button
              onClick={() => {
                setShowSave(false)
                setTemplateName('')
              }}
              className="btn-secondary"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {templates.length === 0 ? (
        <p className="text-sm text-gray-500 text-center py-4">
          No saved templates yet. Configure your data types and save them as a template!
        </p>
      ) : (
        <div className="space-y-2">
          {templates.map((template) => (
            <div
              key={template.id}
              className="flex items-center justify-between p-3 rounded-lg border border-gray-200 hover:border-primary-300 transition-all"
            >
              <div className="flex-1">
                <div className="font-medium text-gray-900">{template.name}</div>
                <div className="text-sm text-gray-600">
                  {template.dataTypes.length} field{template.dataTypes.length !== 1 ? 's' : ''}: {template.dataTypes.join(', ')}
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => loadTemplate(template)}
                  className="text-sm text-primary-600 hover:text-primary-700 font-medium px-3 py-1 hover:bg-primary-50 rounded"
                >
                  Load
                </button>
                <button
                  onClick={() => deleteTemplate(template.id)}
                  className="text-red-600 hover:text-red-700 p-1 hover:bg-red-50 rounded"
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
