/**
 * Simple local user identity. In a real app this would come from auth.
 * Kept minimal — no passwords, just a local identity for the demo.
 */

/**
 * @typedef {Object} LocalUser
 * @property {string} id
 * @property {string} name
 * @property {string} neighborhood
 */

/**
 * Creates or loads a local user.
 * @param {{ name: string, neighborhood?: string }} input
 * @returns {LocalUser}
 */
export function createUser(input) {
  if (!input.name || input.name.trim().length < 1) {
    throw new Error('User name is required');
  }
  return {
    id: crypto.randomUUID(),
    name: input.name.trim(),
    neighborhood: (input.neighborhood || 'Local area').trim(),
  };
}
