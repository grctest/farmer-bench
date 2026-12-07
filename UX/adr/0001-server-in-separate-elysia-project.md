# ADR 0001: Server in a separate Elysia project

- Status: accepted
- Date: 2026-12-07

## Context

The benchmark's layering gate pins `core < catalog < engine < {tools, runner} < {providers, season} < {cli, public}` and the architecture table has a checked fingerprint. The dashboard needs HTTP routing, static serving, request validation, child processes, and long-lived SSE connections, none of which belong in the simulation layers.

## Decision

The HTTP server lives in `src/_elysia/app`, a separate Bun/Elysia project outside `src/farmbench`. It imports the benchmark through `src/farmbench/index.ts` and keeps benchmark rules out of the server. The web client lives in `src/_astro` and talks to the server only over HTTP and SSE.

## Consequences

- The root architecture gate, root tsconfig, and root lint scope exclude both projects; each owns its tsconfig, lockfile, and checks.
- The server can add HTTP and process concerns without touching the layer table or the pinned fingerprint.
- New benchmark capabilities needed by the server must be exposed deliberately through the public API surface and its manifest.
- Persistence and validity remain leaf consumers; they never import the server.
