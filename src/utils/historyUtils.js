const HISTORY_KEY = 'test-data-history'
const MAX_HISTORY = 10

export function saveToHistory(config) {
  try {
    const history = getHistory()
    const newEntry = {
      id: Date.now().toString(),
      ...config
    }
    
    // Add to beginning and limit to MAX_HISTORY
    const updated = [newEntry, ...history].slice(0, MAX_HISTORY)
    localStorage.setItem(HISTORY_KEY, JSON.stringify(updated))
  } catch (error) {
    console.error('Failed to save to history:', error)
  }
}

export function getHistory() {
  try {
    const saved = localStorage.getItem(HISTORY_KEY)
    return saved ? JSON.parse(saved) : []
  } catch (error) {
    console.error('Failed to load history:', error)
    return []
  }
}

export function clearHistory() {
  try {
    localStorage.removeItem(HISTORY_KEY)
  } catch (error) {
    console.error('Failed to clear history:', error)
  }
}

export function deleteHistoryItem(id) {
  try {
    const history = getHistory()
    const updated = history.filter(item => item.id !== id)
    localStorage.setItem(HISTORY_KEY, JSON.stringify(updated))
  } catch (error) {
    console.error('Failed to delete history item:', error)
  }
}
