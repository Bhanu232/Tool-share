/**
 * Behavioural tests for domain logic.
 * Run with: node --experimental-vm-modules tests/domain.test.js
 * Or open in a browser that supports modules and check console.
 * Tests are deterministic and only exercise public interfaces.
 */

import { createTool, markBorrowed, filterTools } from '../src/domain/tool.js';
import { createRequest, transitionRequest } from '../src/domain/request.js';

function assert(condition, message) {
  if (!condition) throw new Error(message || 'Assertion failed');
}

function assertThrows(fn, expectedMessage) {
  try {
    fn();
    throw new Error('Expected function to throw');
  } catch (err) {
    if (expectedMessage && !err.message.includes(expectedMessage)) {
      throw new Error(`Expected error containing "${expectedMessage}", got "${err.message}"`);
    }
  }
}

// Tool invariants
const tool = createTool({
  name: 'Hammer',
  category: 'hand',
  ownerId: 'user-1',
  condition: 'excellent',
});
assert(tool.available === true, 'New tool should be available');
assert(tool.name === 'Hammer');

assertThrows(() => createTool({ name: 'A', category: 'hand', ownerId: 'u' }), 'at least 2');
assertThrows(() => createTool({ name: 'Drill', category: 'invalid', ownerId: 'u' }), 'Invalid category');

const borrowed = markBorrowed(tool);
assert(borrowed.available === false);
assertThrows(() => markBorrowed(borrowed), 'already borrowed');

// Request transitions — only valid states
const req = createRequest({ toolId: 't1', requesterId: 'r1', ownerId: 'o1' });
assert(req.status === 'pending');

const accepted = transitionRequest(req, 'accepted');
assert(accepted.status === 'accepted');

assertThrows(() => transitionRequest(req, 'returned'), 'Cannot transition'); // from pending
assertThrows(() => transitionRequest(accepted, 'pending'), 'Cannot transition');
assertThrows(() => createRequest({ toolId: 't', requesterId: 'same', ownerId: 'same' }), 'own tool');

// Filtering
const tools = [
  createTool({ name: 'Saw', category: 'power', ownerId: 'a' }),
  createTool({ name: 'Hose', category: 'garden', ownerId: 'b', available: false }),
];
const power = filterTools(tools, { category: 'power' });
assert(power.length === 1 && power[0].name === 'Saw');

const available = filterTools(tools, { availableOnly: true });
assert(available.length === 1);

console.log('All domain tests passed');
