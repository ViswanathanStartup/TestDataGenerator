import { Network } from 'lucide-react'
import { useState } from 'react'

const RELATIONSHIP_TEMPLATES = [
  {
    id: 'none',
    name: 'No Relationships',
    description: 'Generate independent records'
  },
  {
    id: 'ecommerce',
    name: 'E-commerce (Users → Orders → Items)',
    description: 'Users with their orders and order items',
    structure: {
      users: { count: 1, fields: ['names', 'emails', 'addresses'] },
      orders: { count: 3, parent: 'users', fields: ['orderDate', 'status', 'total'] },
      items: { count: 5, parent: 'orders', fields: ['productName', 'quantity', 'price'] }
    }
  },
  {
    id: 'company',
    name: 'Company (Companies → Employees → Projects)',
    description: 'Companies with employees and their projects',
    structure: {
      companies: { count: 1, fields: ['companies', 'addresses', 'phones'] },
      employees: { count: 10, parent: 'companies', fields: ['names', 'emails', 'phones'] },
      projects: { count: 5, parent: 'employees', fields: ['projectName', 'status', 'deadline'] }
    }
  },
  {
    id: 'social',
    name: 'Social (Users → Posts → Comments)',
    description: 'Users with posts and comments',
    structure: {
      users: { count: 1, fields: ['names', 'emails'] },
      posts: { count: 5, parent: 'users', fields: ['title', 'content', 'date'] },
      comments: { count: 15, parent: 'posts', fields: ['commentText', 'author', 'date'] }
    }
  },
  {
    id: 'school',
    name: 'School (Schools → Classes → Students)',
    description: 'Schools with classes and enrolled students',
    structure: {
      schools: { count: 1, fields: ['companies', 'addresses'] },
      classes: { count: 5, parent: 'schools', fields: ['className', 'grade', 'teacher'] },
      students: { count: 20, parent: 'classes', fields: ['names', 'emails'] }
    }
  }
]

export default function RelationshipBuilder({ onRelationshipChange }) {
  const [selectedTemplate, setSelectedTemplate] = useState('none')

  const handleTemplateChange = (templateId) => {
    setSelectedTemplate(templateId)
    const template = RELATIONSHIP_TEMPLATES.find(t => t.id === templateId)
    onRelationshipChange(template)
  }

  const selectedInfo = RELATIONSHIP_TEMPLATES.find(t => t.id === selectedTemplate)

  return (
    <div className="card">
      <div className="flex items-center gap-2 mb-4">
        <Network className="w-5 h-5 text-primary-600" />
        <h2 className="text-lg font-semibold text-gray-900">Data Relationships</h2>
      </div>

      <p className="text-sm text-gray-600 mb-4">
        Generate related datasets with parent-child relationships
      </p>

      <div className="space-y-3">
        {RELATIONSHIP_TEMPLATES.map((template) => (
          <label
            key={template.id}
            className={`flex items-start p-4 rounded-lg border-2 cursor-pointer transition-all ${
              selectedTemplate === template.id
                ? 'border-primary-500 bg-primary-50'
                : 'border-gray-200 hover:border-gray-300'
            }`}
          >
            <input
              type="radio"
              name="relationship"
              value={template.id}
              checked={selectedTemplate === template.id}
              onChange={(e) => handleTemplateChange(e.target.value)}
              className="mt-1 w-4 h-4 text-primary-600 focus:ring-primary-500"
            />
            <div className="ml-3 flex-1">
              <div className="font-medium text-gray-900">{template.name}</div>
              <div className="text-sm text-gray-600 mt-0.5">{template.description}</div>
              
              {template.structure && selectedTemplate === template.id && (
                <div className="mt-3 p-3 bg-white rounded border border-primary-200">
                  <div className="text-xs font-medium text-gray-700 mb-2">
                    Structure Preview:
                  </div>
                  {Object.entries(template.structure).map(([key, config], index) => (
                    <div key={key} className="text-xs text-gray-600 flex items-center gap-2">
                      <span className="font-mono bg-gray-100 px-2 py-0.5 rounded">
                        {key}
                      </span>
                      <span className="text-gray-400">→</span>
                      <span>{config.count} record{config.count !== 1 ? 's' : ''}</span>
                      {config.parent && (
                        <>
                          <span className="text-gray-400">per</span>
                          <span className="font-mono bg-gray-100 px-2 py-0.5 rounded">
                            {config.parent}
                          </span>
                        </>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </label>
        ))}
      </div>

      {selectedTemplate !== 'none' && (
        <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
          <p className="text-sm text-blue-800">
            💡 Relationships will generate connected data with foreign keys linking records together.
          </p>
        </div>
      )}
    </div>
  )
}
