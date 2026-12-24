/**
 * Composition root.
 * Wires domain, storage, and UI. Domain stays free of framework and storage concerns.
 */

import { createTool, markBorrowed, markAvailable, filterTools } from './domain/tool.js';
import { createRequest, transitionRequest } from './domain/request.js';
import { createUser } from './domain/user.js';
import { loadData, saveData, seedSampleTools } from './storage/localStorage.js';
import { renderApp } from './ui/render.js';

const root = document.getElementById('app');

let state = {
  tools: [],
  requests: [],
  currentUser: null,
  activeTab: 'browse',
  filter: { category: 'all', availableOnly: true, search: '' },
};

function init() {
  const data = loadData();
  state.tools = data.tools;
  state.requests = data.requests;
  state.currentUser = data.currentUser;

  // Seed sample tools on first run so browse is useful
  if (state.tools.length === 0) {
    state.tools = seedSampleTools('system');
    persist();
  }

  render();
}

function persist() {
  saveData({
    tools: state.tools,
    requests: state.requests,
    currentUser: state.currentUser,
  });
}

function render() {
  renderApp(root, state, actions);
}

const actions = {
  setUser(input) {
    try {
      state.currentUser = createUser(input);
      persist();
      render();
    } catch (err) {
      alert(err.message);
    }
  },

  setTab(tab) {
    state.activeTab = tab;
    render();
  },

  setFilter(partial) {
    state.filter = { ...state.filter, ...partial };
    render();
  },

  addTool(input) {
    try {
      const tool = createTool({ ...input, ownerId: state.currentUser.id });
      state.tools = [...state.tools, tool];
      persist();
      render();
    } catch (err) {
      alert(err.message);
    }
  },

  requestTool(toolId, message) {
    const tool = state.tools.find(t => t.id === toolId);
    if (!tool || !tool.available) {
      alert('Tool is no longer available');
      return;
    }
    try {
      const req = createRequest({
        toolId,
        requesterId: state.currentUser.id,
        ownerId: tool.ownerId,
        message,
      });
      state.requests = [...state.requests, req];
      // Optimistically mark unavailable? Or wait for accept. For demo, mark on accept.
      persist();
      state.activeTab = 'requests';
      render();
      alert('Request sent!');
    } catch (err) {
      alert(err.message);
    }
  },

  transitionRequest(requestId, newStatus) {
    const idx = state.requests.findIndex(r => r.id === requestId);
    if (idx === -1) return;
    try {
      const updated = transitionRequest(state.requests[idx], newStatus);
      state.requests = [
        ...state.requests.slice(0, idx),
        updated,
        ...state.requests.slice(idx + 1),
      ];

      // Side effect: update tool availability on accept/return
      if (newStatus === 'accepted') {
        const toolIdx = state.tools.findIndex(t => t.id === updated.toolId);
        if (toolIdx !== -1) {
          state.tools[toolIdx] = markBorrowed(state.tools[toolIdx]);
        }
      }
      if (newStatus === 'returned') {
        const toolIdx = state.tools.findIndex(t => t.id === updated.toolId);
        if (toolIdx !== -1) {
          state.tools[toolIdx] = markAvailable(state.tools[toolIdx]);
        }
      }

      persist();
      render();
    } catch (err) {
      alert(err.message);
    }
  },
};

// Service worker registration for offline / installability
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./service-worker.js').catch(err => {
      console.warn('SW registration failed', err);
    });
  });
}

init();
