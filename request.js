/**
 * Domain model for borrow requests.
 * Status is a discriminated union — only valid states are representable.
 */

/**
 * @typedef {'pending' | 'accepted' | 'declined' | 'returned'} RequestStatus
 */

/**
 * @typedef {Object} BorrowRequest
 * @property {string} id
 * @property {string} toolId
 * @property {string} requesterId
 * @property {string} ownerId
 * @property {RequestStatus} status
 * @property {string} [message]
 * @property {number} createdAt
 * @property {number} [updatedAt]
 */

/**
 * Creates a new borrow request. Always starts as 'pending'.
 * @param {{ toolId: string, requesterId: string, ownerId: string, message?: string }} input
 * @returns {BorrowRequest}
 * @throws {Error}
 */
export function createRequest(input) {
  if (!input.toolId || !input.requesterId || !input.ownerId) {
    throw new Error('Request requires toolId, requesterId, and ownerId');
  }
  if (input.requesterId === input.ownerId) {
    throw new Error('Cannot request your own tool');
  }

  return {
    id: crypto.randomUUID(),
    toolId: input.toolId,
    requesterId: input.requesterId,
    ownerId: input.ownerId,
    status: 'pending',
    message: (input.message || '').trim(),
    createdAt: Date.now(),
  };
}

/**
 * Transitions a request to a new status. Enforces valid transitions.
 * @param {BorrowRequest} request
 * @param {RequestStatus} newStatus
 * @returns {BorrowRequest}
 * @throws {Error} on invalid transition
 */
export function transitionRequest(request, newStatus) {
  const validTransitions = {
    pending: ['accepted', 'declined'],
    accepted: ['returned'],
    declined: [],
    returned: [],
  };

  if (!validTransitions[request.status].includes(newStatus)) {
    throw new Error(`Cannot transition from '${request.status}' to '${newStatus}'`);
  }

  return {
    ...request,
    status: newStatus,
    updatedAt: Date.now(),
  };
}

/**
 * Checks if a request is still open (pending or accepted).
 * @param {BorrowRequest} request
 * @returns {boolean}
 */
export function isOpen(request) {
  return request.status === 'pending' || request.status === 'accepted';
}
