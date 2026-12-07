# Testing and quality gates

This document defines how the dashboard, server, and human mode are verified, and how they integrate with the existing `bun run check` chain.

## 1. Principles

- No engine behavior changes. Golden tests must remain byte-identical.
- The server is tested through its HTTP surface, not by calling route handlers directly, except for pure validators.
- Human mode is tested for parity: same calls must produce the same state hash and score as AI mode.
- Security controls are tested as negative cases.
- UI logic is extracted into pure functions so it can be tested without a DOM harness.
- Every new dependency must pass the existing security audit.

## 2. Test layers

### 2.1 Unit tests

Server:

- `protocol.ts`: envelope validators, event discriminators, unknown-field rejection, string length limits.
- `paths.ts`: `runRef` encode/decode, traversal rejection, segment limits, containment checks.
- `redact.ts`: config view never includes the key; run view omits the seed; score view preserves cents.
- `errors.ts`: error code to HTTP status mapping; no stack traces in envelopes.
- `sse.ts`: event framing, heartbeat, ring buffer, `Last-Event-ID` replay, slow-client drop.
- `jobs/kinds.ts`: argv builders for every job kind; no shell; redaction.
- `jobs/registry.ts`: caps, state transitions, cancel idempotence.
- `sessions/turn-queue.ts`: one pending turn, stale turn id, double submit, cancel, abort.
- `sessions/human-provider.ts`: resolves with submitted calls; interrupted on abort; rejects invalid calls.
- `sessions/copilot-provider.ts`: approve, edit, reject without extra round; fallback to manual.
- `sessions/observation.ts`: projection is stable and bounded.
- `sessions/tools.ts`: filtering by phase and availability.
- `sessions/leaderboard.ts`: human-only filter; hybrid and practice exclusion.

Web:

- `lib/route-query.ts`: parse and serialize every page query; unknown values fall back to the list view.
- `state/session-state.ts`: reducer for every event; out-of-order events; duplicate turn ids.
- `forms/schema.ts`: supported JSON Schema subset; unsupported fallback; required fields; enums.
- `api/client.ts`: URL building, error mapping, abort.
- `components/farm/map.ts`: geometry scaling and selection.

Runner and season:

- `runProviderDay` with a `startPhase` at afternoon produces the same terminal state as an uninterrupted run with the same calls.
- `onTurn` hook is called once per round with the expected session and tools.
- Human provider parity: scripted human calls equal scripted AI calls on the same seed.

### 2.2 Integration tests

Spin up the server on an ephemeral port with a temporary data directory.

Fixtures:

- Empty data directory.
- One managed run created directly with `createManagedRun` and a few committed phases.
- One corrupt run directory.
- One locked run.
- One season with a manifest, report, and progress journal.
- One result card for the AI board and one for the human board.

Cases:

- `GET /api/config` never contains a key.
- `GET /api/runs` lists fixtures with correct badges.
- `GET /api/runs/:runRef` returns a detail and `404` for unknown.
- Replay paging returns absolute indices and respects limits.
- Replay diff matches `diffFrames`.
- Timeline and report endpoints return validated shapes.
- Leaderboard endpoint returns the validated board.
- `POST /api/jobs` with an invalid field returns `400`; with a valid mock provider starts a job and streams logs.
- Cancel a job and observe `canceled`.
- `POST /api/sessions` creates a human session with a mock catalog; a scripted turn advances the state; the store has a new snapshot.
- A second session for the same run returns `409`.
- Resume: stop the server, start it again, resume the session, and verify the state hash.
- Traversal attempts return `403` or `400`, never file contents.
- Cross-origin mutation returns `403`.
- Oversized body returns `413`.
- SSE reconnect with `Last-Event-ID` replays missed events.

### 2.3 End-to-end tests

The first release uses a documented manual checklist. Optional Playwright coverage in a later milestone:

1. Start the server and open the dashboard.
2. Open a fixture run, step replay frames, and view a diff.
3. Start a mock season and watch progress.
4. Play a morning phase: select a field, plant, submit, advance.
5. Copilot: approve an AI proposal.
6. Restart the server and resume the session.
7. Verify the human board shows the run and the AI board does not.

If Playwright is added, it is a dev dependency and runs outside `bun test` unless explicitly enabled.

### 2.4 Golden and regression tests

- `bun run golden` must pass unchanged.
- `bun run reference:check` must pass unchanged.
- Any change to `providers/session.ts` or `season/attempt.ts` requires:
  - full unit and integration tests;
  - golden tests;
  - a state-hash parity test for the human/AI same-calls case;
  - a note in `CHANGELOG.md` with `Comparability: unchanged`.

## 3. Parity tests

The most important tests:

```ts
test('human and AI calls on the same seed reach the same state', async () => {
  const calls = [
    { name: 'plant_crop', args: { fieldId: 'F-001', cropId: 'corn' } },
    { name: 'end_phase', args: {} },
  ];
  const ai = await runScriptedCalls(seed, calls);
  const human = await runHumanCalls(seed, calls);
  expect(human.stateHash).toBe(ai.stateHash);
});
```

Additional parity assertions:

- The available tool set in a phase is identical.
- The round cost of a batch is identical.
- A failed batch rolls back identically.
- `playPromptParityReport` remains green for the human tool surface.

## 4. Gate integration

Current `check` chain in `package.json`:

```text
lint, arch, cycles, file-size, function-size, types, orphans,
unused-exports, floating-promises, catalog, realities:check,
checklist:check, security, methodology:check, api:check, api:barrels,
check-budgets, release-check, reference:check, test
```

Additions:

| Script | Command | When |
|---|---|---|
| `web:types` | `bun run --cwd src/_astro astro check` | Add to `check` |
| `web:lint` | `biome check src/_astro` | Add to `check` |
| `web:build` | `bun run --cwd src/_astro build` | Add to `check` |
| `serve:types` | `bun run --cwd src/_elysia/app typecheck` | Add to `check` |
| `serve:test` | Elysia server tests | Always |
| `web:test` | `bun test src/_astro` if pure tests exist | Add when tests exist |

The root `tsconfig.json` includes `src`, `tests`, and `scripts`; add `src/_astro` and `src/_elysia` to its `exclude`. Each project owns its tsconfig. The `types` script remains for the root; `web:types` covers Astro and `serve:types` covers Elysia.

`lint` currently runs `biome check src tests scripts`, which would now include `src/_astro` and `src/_elysia`. Exclude both from the root command and add separate `web:lint` and `serve:lint` commands, so each project's own config and ignore rules apply.

The file-size gate counts every tracked text file. Keep each plan and source file under 1500 lines. `src/_astro/dist`, `node_modules`, and the generated shadcn primitives directory are gitignored or excluded as appropriate.

The unused-export gate reads the root tsconfig. Astro and Elysia files are outside it, so their exports are not flagged. Benchmark exports remain inside and must have consumers or a baseline entry.

The orphan-module gate covers only `engine`, `tools`, `runner`, `providers`, `season`. Modules under `src/_elysia/app` are not checked, but they should still have callers.

The architecture gate scans `src/**/*.ts`, `tests/**/*.ts`, and `scripts/**/*.ts`. Exclude `src/_astro/**` and `src/_elysia/**`. Elysia accesses the benchmark through the public surface (`src/farmbench/index.ts`); it must not import private benchmark internals.

The API manifest and barrels check only the public `src/farmbench/index.ts` surface. Do not export server internals from the public API. If a shared protocol type is needed by external consumers, export it deliberately and update the manifest.

## 5. Test fixtures and helpers

Create `tests/helpers/server-fixture.ts`:

```ts
interface ServerFixture {
  url: string;
  dataDir: string;
  close(): Promise<void>;
  request<T>(path: string, init?: RequestInit): Promise<ApiResponse<T>>;
  sse(path: string): AsyncIterable<SseEvent>;
}
```

Rules:

- Use `mkdtemp` under the OS temp directory.
- Start on port 0 and read the assigned port.
- Close the server and remove the directory in `afterEach`.
- Never use the user's real data directory.
- Never use real provider keys; use mock providers.

Run fixtures can be created with `createRun` + `createManagedRun` + `commitPhase`, or by invoking the CLI in a temp data directory. Prefer the library path for speed.

## 6. Performance tests

Lightweight benchmarks, not gates:

- Enumerate 500 run directories under 200 ms.
- Replay 100 frames under 100 ms.
- SSE fanout to 10 clients with 1000 events under 500 ms.
- Tool list projection for all available tools under 20 ms.
- Session turn round-trip (excluding human think time) under 50 ms.

Record results in the PR description. Add a gate only if a regression is likely.

## 7. Accessibility checks

- Keyboard-only walkthrough of every screen.
- Focus order and dialog trap.
- Screen reader labels for icon buttons.
- Contrast check on both themes.
- `prefers-reduced-motion` respected.
- Optional axe scan if the dependency is approved.

## 8. Manual test checklist

Before calling the dashboard beta:

- [ ] Empty data directory shows a helpful overview.
- [ ] A run with 100+ snapshots pages smoothly.
- [ ] A season starts and streams progress.
- [ ] Cancel leaves a consistent state.
- [ ] Human morning, afternoon, evening, and night advance correctly.
- [ ] Reflection works.
- [ ] Bankruptcy is displayed and scored.
- [ ] Copilot approval and rejection work.
- [ ] Advisor does not affect the run.
- [ ] Resume after restart works.
- [ ] Practice branching works.
- [ ] Human board excludes AI runs and vice versa.
- [ ] No key or seed appears in a public export.
- [ ] Mobile-width layout is usable.
- [ ] Dark and light themes are readable.

## 9. Documentation gates

When the feature is implemented:

- Update `lat.md/` with sections for the server, dashboard, human session, and autonomy labels.
- Add a `CHANGELOG.md` entry under Unreleased with the comparability statement.
- Update `README.md` with `farmbench serve` and the dashboard.
- Update `CONTRIBUTING.md` with web build and test commands.
- Add ADRs for:
  - server in the separate `src/_elysia/app` project importing the benchmark public API;
  - SSE over WebSockets;
  - human and AI boards separation;
  - autonomy labels and hybrid exclusion.

## 10. Definition of done for tests

- New server and web code has unit tests for pure logic.
- Integration tests cover every endpoint and every error class.
- Parity tests prove human and AI dispatch equivalence.
- Golden and reference checks are unchanged.
- The full `bun run check` passes.
- Security negative tests pass.
- The manual checklist is complete for beta.
