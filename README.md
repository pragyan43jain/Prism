# Glassbox Stream Visualizer

React dashboard for exploring reactive stream events. It starts in demo mode with a local event sequence, so the graph and status behavior can be built before the backend is available.

**Live demo:** [prism-virid-beta.vercel.app](https://prism-virid-beta.vercel.app/)

## Run locally

```sh
npm install
npm run dev
```

Use **Play all**, **Trigger error**, and **Recovery** to replay the sample scenarios. **Reset view** clears the graph state and event timeline.

## Connect an SSE endpoint

Create `.env.local` and set the endpoint URL:

```env
VITE_SSE_URL=http://localhost:8080/api/events
```

The endpoint should send JSON events matching the shared `schemaVersion: 1` event contract. Events with a `nodeId` not present in the current graph are ignored visually. Remove the setting to return to sample mode. The browser's `EventSource` reconnect behavior is used automatically.

## Frontend structure

- `src/events.js`: sample event sequence and graph topology.
- `src/App.jsx`: graph rendering, event replay, node status, and optional SSE connection.
- `src/styles.css`: dashboard styling and responsive layout.
