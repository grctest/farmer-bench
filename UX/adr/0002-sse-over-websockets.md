# ADR 0002: Server-Sent Events for live updates

- Status: accepted
- Date: 2026-12-07

## Context

The dashboard needs live job logs, season progress, and human turn events from server to browser. Client actions already travel as ordinary JSON POST requests. The server is local and single-operator.

## Decision

Use Server-Sent Events for server-to-client streams and POST for client-to-server mutations. Each stream uses named events, monotonic ids, a bounded replay ring, `Last-Event-ID` (or the `lastEventId` query fallback), and heartbeats.

## Consequences

- Reconnects and missed-event replay are simple and work with the browser's native `EventSource`.
- No WebSocket dependency or bidirectional protocol is needed; the client never needs a server push channel for mutations.
- Slow clients are disconnected at the configured queue limit instead of growing memory without bound.
- If interactive latency ever becomes a problem, a WebSocket upgrade would need a new ADR.
