/**
 * Convert JSON data to CSV format
 */
export function jsonToCsv(jsonData) {
  try {
    const data = JSON.parse(jsonData)
    if (!Array.isArray(data) || data.length === 0) {
      throw new Error('Invalid data format')
    }

    // Get headers from first object
    const headers = Object.keys(data[0])
    
    // Create CSV header row
    const csvHeaders = headers.join(',')
    
    // Create CSV data rows
    const csvRows = data.map(row => {
      return headers.map(header => {
        const value = row[header]
        // Escape quotes and wrap in quotes if contains comma, quote, or newline
        if (typeof value === 'string' && (value.includes(',') || value.includes('"') || value.includes('\n'))) {
          return `"${value.replace(/"/g, '""')}"`
        }
        return value
      }).join(',')
    })
    
    return [csvHeaders, ...csvRows].join('\n')
  } catch (error) {
    throw new Error('Failed to convert to CSV: ' + error.message)
  }
}

/**
 * Convert JSON data to SQL INSERT statements
 */
export function jsonToSql(jsonData, tableName = 'test_data') {
  try {
    const data = JSON.parse(jsonData)
    if (!Array.isArray(data) || data.length === 0) {
      throw new Error('Invalid data format')
    }

    const headers = Object.keys(data[0])
    const columnNames = headers.join(', ')
    
    const insertStatements = data.map((row, index) => {
      const values = headers.map(header => {
        const value = row[header]
        if (value === null || value === undefined) {
          return 'NULL'
        }
        if (typeof value === 'string') {
          // Escape single quotes
          return `'${value.replace(/'/g, "''")}'`
        }
        if (typeof value === 'number') {
          return value
        }
        return `'${String(value)}'`
      }).join(', ')
      
      return `INSERT INTO ${tableName} (${columnNames}) VALUES (${values});`
    })
    
    return insertStatements.join('\n')
  } catch (error) {
    throw new Error('Failed to convert to SQL: ' + error.message)
  }
}

/**
 * Download data as a file
 */
export function downloadFile(content, filename, contentType) {
  const blob = new Blob([content], { type: contentType })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

/**
 * Format JSON with proper indentation
 */
export function formatJson(jsonData) {
  try {
    const data = JSON.parse(jsonData)
    return JSON.stringify(data, null, 2)
  } catch (error) {
    return jsonData
  }
}
