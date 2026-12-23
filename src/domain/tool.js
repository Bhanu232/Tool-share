/**
 * Domain model for tools.
 * Pure data and invariants. No storage or UI dependencies.
 */

/**
 * @typedef {'garden' | 'power' | 'hand' | 'outdoor' | 'kitchen' | 'other'} ToolCategory
 */

/**
 * @typedef {Object} Tool
 * @property {string} id
 * @property {string} name
 * @property {string} description
 * @property {ToolCategory} category
 * @property {string} ownerId
 * @property {boolean} available
 * @property {'excellent' | 'good' | 'fair'} condition
 * @property {number} createdAt - timestamp
 */

/**
 * Creates a new Tool. Enforces invariants.
 * @param {Omit<Tool, 'id' | 'createdAt' | 'available'> & { id?: string, available?: boolean }} input
 * @returns {Tool}
 * @throws {Error} if invalid
 */
export function createTool(input) {
  if (!input.name || typeof input.name !== 'string' || input.name.trim().length < 2) {
    throw new Error('Tool name must be at least 2 characters');
  }
  if (!input.ownerId || typeof input.ownerId !== 'string') {
    throw new Error('Tool must have an ownerId');
  }
  const validCategories = ['garden', 'power', 'hand', 'outdoor', 'kitchen', 'other'];
  if (!validCategories.includes(input.category)) {
    throw new Error(`Invalid category. Must be one of: ${validCategories.join(', ')}`);
  }
  const validConditions = ['excellent', 'good', 'fair'];
  if (input.condition && !validConditions.includes(input.condition)) {
    throw new Error(`Invalid condition. Must be one of: ${validConditions.join(', ')}`);
  }

  return {
    id: input.id || crypto.randomUUID(),
    name: input.name.trim(),
    description: (input.description || '').trim(),
    category: input.category,
    ownerId: input.ownerId,
    available: input.available !== false,
    condition: input.condition || 'good',
    createdAt: Date.now(),
  };
}

/**
 * Marks a tool as unavailable (e.g., borrowed).
 * @param {Tool} tool
 * @returns {Tool}
 */
export function markBorrowed(tool) {
  if (!tool.available) {
    throw new Error('Tool is already borrowed');
  }
  return { ...tool, available: false };
}

/**
 * Marks a tool as available again.
 * @param {Tool} tool
 * @returns {Tool}
 */
export function markAvailable(tool) {
  return { ...tool, available: true };
}

/**
 * Filters tools by category and availability.
 * @param {Tool[]} tools
 * @param {{ category?: ToolCategory, availableOnly?: boolean, search?: string }} filters
 * @returns {Tool[]}
 */
export function filterTools(tools, filters = {}) {
  return tools.filter(tool => {
    if (filters.availableOnly && !tool.available) return false;
    if (filters.category && tool.category !== filters.category) return false;
    if (filters.search) {
      const q = filters.search.toLowerCase();
      if (!tool.name.toLowerCase().includes(q) && !tool.description.toLowerCase().includes(q)) {
        return false;
      }
    }
    return true;
  });
}
