# Neighborhood Tool Share

A complete, installable Progressive Web App for borrowing and lending tools with neighbors.

## Architecture

The codebase is structured for high cohesion and low coupling:

- **`src/domain/`** — Pure domain logic (tools, requests, users). No DOM, no storage, no framework. Invariants are enforced by construction (e.g. request status is a closed set of strings; invalid transitions throw).
- **`src/storage/`** — Hides localStorage behind a small interface. Domain never imports it.
- **`src/ui/`** — Rendering and event binding. Receives data and callbacks; does not know about persistence.
- **`src/app.js`** — Composition root. Wires everything together and holds the single source of state.

Dependencies are explicit and acyclic: UI → domain, app → domain + storage + UI. Domain has zero external dependencies.

Adding a new storage backend (e.g. IndexedDB or a remote API) requires one new module and a one-line change in the composition root.

## Running on your phone

1. Download and unzip this folder.
2. Open `index.html` in Chrome on Android (or any modern browser).
   - For best results (and to allow the service worker), serve the folder over HTTP.  
     On a computer: `python3 -m http.server 8000` then visit `http://your-computer-ip:8000` on your phone.
   - Or use any static file server app.
3. In Chrome: menu → “Add to Home screen” / “Install app”. It will appear like a native app and work offline.

The app seeds sample tools on first run so you can immediately browse and request them. Your own tools and requests persist in localStorage.

## Tests

Domain tests are in `tests/domain.test.js`. They exercise only public interfaces and are deterministic.

```bash
node --experimental-vm-modules tests/domain.test.js
```

## Design notes

- Request status is modeled so only valid states exist. There is no combination of booleans that can represent an impossible state.
- Tool creation and request transitions fail early with clear messages.
- All user-facing strings are escaped.
- Minimal third-party dependencies (none).
