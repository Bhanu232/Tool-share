/**
 * Storage adapter. Hides localStorage details behind a small interface.
 * Domain never imports this; the composition root wires it in.
 */

const STORAGE_KEY = 'neighborhood-tool-share-v1';

/**
 * @typedef {Object} AppData
 * @property {import('./domain/tool.js').Tool[]} tools
 * @property {import('./domain/request.js').BorrowRequest[]} requests
 * @property {import('./domain/user.js').LocalUser | null} currentUser
 */

/**
 * @returns {AppData}
 */
export function loadData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyData();
    const parsed = JSON.parse(raw);
    // Basic shape check — fail early if corrupted
    if (!Array.isArray(parsed.tools) || !Array.isArray(parsed.requests)) {
      console.warn('Corrupted storage, resetting');
      return emptyData();
    }
    return {
      tools: parsed.tools,
      requests: parsed.requests,
      currentUser: parsed.currentUser || null,
    };
  } catch (err) {
    console.error('Failed to load data', err);
    return emptyData();
  }
}

/**
 * @param {AppData} data
 */
export function saveData(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (err) {
    console.error('Failed to save data', err);
    // In production this would emit a metric; for demo we just log
  }
}

function emptyData() {
  return { tools: [], requests: [], currentUser: null };
}

/**
 * Seeds sample tools for first-time users so the app is useful immediately.
 * @param {string} ownerId
 * @returns {import('./domain/tool.js').Tool[]}
 */
export function seedSampleTools(ownerId) {
  // Sample tools "owned" by fictional neighbors
  const samples = [
    { name: 'Cordless Drill', description: '18V with 2 batteries', category: 'power', condition: 'excellent' },
    { name: 'Garden Hose', description: '50ft with nozzle', category: 'garden', condition: 'good' },
    { name: 'Ladder 6ft', description: 'Aluminum step ladder', category: 'outdoor', condition: 'good' },
    { name: 'Pressure Washer', description: 'Electric, 1500 PSI', category: 'outdoor', condition: 'fair' },
    { name: 'Circular Saw', description: '7-1/4 inch blade', category: 'power', condition: 'excellent' },
  ];
  return samples.map(s => ({
    ...s,
    id: crypto.randomUUID(),
    ownerId: 'neighbor-' + Math.random().toString(36).slice(2, 8),
    available: true,
    createdAt: Date.now() - Math.random() * 86400000 * 30,
  }));
}
