/**
 * UI rendering and event handling.
 * Depends on domain functions and receives data/callbacks — no direct storage access.
 */

import { filterTools } from '../domain/tool.js';
import { isOpen } from '../domain/request.js';

const CATEGORIES = [
  { id: 'all', label: 'All' },
  { id: 'garden', label: 'Garden' },
  { id: 'power', label: 'Power' },
  { id: 'hand', label: 'Hand' },
  { id: 'outdoor', label: 'Outdoor' },
  { id: 'kitchen', label: 'Kitchen' },
  { id: 'other', label: 'Other' },
];

/**
 * Renders the entire app into the given root element.
 * @param {HTMLElement} root
 * @param {Object} state
 * @param {Object} actions
 */
export function renderApp(root, state, actions) {
  const { tools, requests, currentUser, activeTab, filter } = state;

  if (!currentUser) {
    root.innerHTML = renderOnboarding(actions);
    bindOnboarding(root, actions);
    return;
  }

  root.innerHTML = `
    <header class="header">
      <div>
        <h1>Tool Share</h1>
        <p class="subtitle">${escapeHtml(currentUser.neighborhood)} · ${escapeHtml(currentUser.name)}</p>
      </div>
    </header>
    <nav class="tabs">
      <button data-tab="browse" class="${activeTab === 'browse' ? 'active' : ''}">Browse</button>
      <button data-tab="mine" class="${activeTab === 'mine' ? 'active' : ''}">My Tools</button>
      <button data-tab="requests" class="${activeTab === 'requests' ? 'active' : ''}">Requests</button>
      <button data-tab="add" class="${activeTab === 'add' ? 'active' : ''}">Add Tool</button>
    </nav>
    <main class="content">
      ${renderTab(activeTab, state, actions)}
    </main>
  `;

  bindTabs(root, actions);
  bindTabContent(root, activeTab, actions);
}

function renderTab(tab, state, actions) {
  if (tab === 'browse') return renderBrowse(state, actions);
  if (tab === 'mine') return renderMyTools(state);
  if (tab === 'requests') return renderRequests(state, actions);
  if (tab === 'add') return renderAddForm();
  return '';
}

function renderBrowse(state, actions) {
  const filtered = filterTools(state.tools, {
    category: state.filter.category === 'all' ? undefined : state.filter.category,
    availableOnly: state.filter.availableOnly,
    search: state.filter.search,
  }).filter(t => t.ownerId !== state.currentUser.id); // don't show own tools in browse

  return `
    <div class="filters">
      <input type="search" id="search" placeholder="Search tools..." value="${escapeHtml(state.filter.search || '')}" />
      <div class="category-pills">
        ${CATEGORIES.map(c => `
          <button data-category="${c.id}" class="${state.filter.category === c.id ? 'active' : ''}">${c.label}</button>
        `).join('')}
      </div>
      <label class="checkbox">
        <input type="checkbox" id="availableOnly" ${state.filter.availableOnly ? 'checked' : ''} />
        Available only
      </label>
    </div>
    <div class="tool-list">
      ${filtered.length === 0 ? '<p class="empty">No tools match your filters.</p>' : filtered.map(tool => renderToolCard(tool, state, true)).join('')}
    </div>
  `;
}

function renderMyTools(state) {
  const mine = state.tools.filter(t => t.ownerId === state.currentUser.id);
  return `
    <div class="tool-list">
      ${mine.length === 0 ? '<p class="empty">You haven’t added any tools yet.</p>' : mine.map(tool => renderToolCard(tool, state, false)).join('')}
    </div>
  `;
}

function renderRequests(state, actions) {
  const mine = state.requests.filter(r => r.requesterId === state.currentUser.id || r.ownerId === state.currentUser.id);
  if (mine.length === 0) return '<p class="empty">No requests yet.</p>';

  return `
    <div class="request-list">
      ${mine.map(req => {
        const tool = state.tools.find(t => t.id === req.toolId);
        const isOwner = req.ownerId === state.currentUser.id;
        return `
          <div class="request-card">
            <div class="request-header">
              <strong>${escapeHtml(tool?.name || 'Unknown tool')}</strong>
              <span class="status status-${req.status}">${req.status}</span>
            </div>
            <p class="meta">${isOwner ? 'Someone requested' : 'You requested'} this · ${formatDate(req.createdAt)}</p>
            ${req.message ? `<p class="message">“${escapeHtml(req.message)}”</p>` : ''}
            ${renderRequestActions(req, isOwner)}
          </div>
        `;
      }).join('')}
    </div>
  `;
}

function renderRequestActions(req, isOwner) {
  if (req.status === 'pending' && isOwner) {
    return `
      <div class="actions">
        <button data-action="accept" data-id="${req.id}">Accept</button>
        <button data-action="decline" data-id="${req.id}" class="secondary">Decline</button>
      </div>
    `;
  }
  if (req.status === 'accepted' && !isOwner) {
    return `<button data-action="return" data-id="${req.id}">Mark returned</button>`;
  }
  if (req.status === 'accepted' && isOwner) {
    return `<button data-action="return" data-id="${req.id}">Confirm returned</button>`;
  }
  return '';
}

function renderToolCard(tool, state, showRequest) {
  const isMine = tool.ownerId === state.currentUser.id;
  return `
    <article class="tool-card ${!tool.available ? 'unavailable' : ''}">
      <div class="tool-header">
        <h3>${escapeHtml(tool.name)}</h3>
        <span class="badge">${tool.category}</span>
      </div>
      <p class="description">${escapeHtml(tool.description) || 'No description'}</p>
      <div class="tool-meta">
        <span class="condition">${tool.condition}</span>
        <span class="${tool.available ? 'available' : 'borrowed'}">${tool.available ? 'Available' : 'Borrowed'}</span>
      </div>
      ${showRequest && tool.available && !isMine ? `
        <button class="request-btn" data-tool-id="${tool.id}">Request to borrow</button>
      ` : ''}
    </article>
  `;
}

function renderAddForm() {
  return `
    <form id="add-tool-form" class="form">
      <label>Name <input name="name" required minlength="2" /></label>
      <label>Description <textarea name="description" rows="3"></textarea></label>
      <label>Category
        <select name="category" required>
          ${CATEGORIES.filter(c => c.id !== 'all').map(c => `<option value="${c.id}">${c.label}</option>`).join('')}
        </select>
      </label>
      <label>Condition
        <select name="condition">
          <option value="excellent">Excellent</option>
          <option value="good" selected>Good</option>
          <option value="fair">Fair</option>
        </select>
      </label>
      <button type="submit">Add Tool</button>
    </form>
  `;
}

function renderOnboarding(actions) {
  return `
    <div class="onboarding">
      <h1>Neighborhood Tool Share</h1>
      <p>Borrow and lend tools with people nearby. No fees, just neighbors helping neighbors.</p>
      <form id="onboard-form" class="form">
        <label>Your name <input name="name" required /></label>
        <label>Neighborhood <input name="neighborhood" placeholder="e.g. Maple Street" /></label>
        <button type="submit">Get started</button>
      </form>
    </div>
  `;
}

function bindOnboarding(root, actions) {
  const form = root.querySelector('#onboard-form');
  form?.addEventListener('submit', e => {
    e.preventDefault();
    const data = new FormData(form);
    actions.setUser({
      name: data.get('name'),
      neighborhood: data.get('neighborhood'),
    });
  });
}

function bindTabs(root, actions) {
  root.querySelectorAll('[data-tab]').forEach(btn => {
    btn.addEventListener('click', () => actions.setTab(btn.dataset.tab));
  });
}

function bindTabContent(root, tab, actions) {
  if (tab === 'browse') {
    const search = root.querySelector('#search');
    search?.addEventListener('input', () => actions.setFilter({ search: search.value }));
    root.querySelectorAll('[data-category]').forEach(btn => {
      btn.addEventListener('click', () => actions.setFilter({ category: btn.dataset.category }));
    });
    const avail = root.querySelector('#availableOnly');
    avail?.addEventListener('change', () => actions.setFilter({ availableOnly: avail.checked }));
    root.querySelectorAll('.request-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const message = prompt('Optional message to the owner:') || '';
        actions.requestTool(btn.dataset.toolId, message);
      });
    });
  }
  if (tab === 'add') {
    const form = root.querySelector('#add-tool-form');
    form?.addEventListener('submit', e => {
      e.preventDefault();
      const data = new FormData(form);
      actions.addTool({
        name: data.get('name'),
        description: data.get('description'),
        category: data.get('category'),
        condition: data.get('condition'),
      });
      form.reset();
      actions.setTab('mine');
    });
  }
  if (tab === 'requests') {
    root.querySelectorAll('[data-action]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.id;
        const action = btn.dataset.action;
        if (action === 'accept') actions.transitionRequest(id, 'accepted');
        if (action === 'decline') actions.transitionRequest(id, 'declined');
        if (action === 'return') actions.transitionRequest(id, 'returned');
      });
    });
  }
}

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&')
    .replace(/</g, '<')
    .replace(/>/g, '>')
    .replace(/"/g, '"');
}

function formatDate(ts) {
  return new Date(ts).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}
