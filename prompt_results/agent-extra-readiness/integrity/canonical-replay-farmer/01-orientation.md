# Stage 1 — Orientation

Does an agent driving a fixed-seed season through tools see the canonical state hash before and after it acts?

## Intent

`lat.md/tools.md#Observations` says observations project farm truth to the agent without leaking internals; `lat.md/provenance-integrity.md#Canonical hashing` says hashes bind state into a verifiable chain; `lat.md/design-decisions.md#Hash order` says observation ordering reaches prompts and transcript hashes. A canonical-replay agent needs the state hash as an observable checkpoint so it can assert "this action changed state from hash A to hash B" and later compare that chain to the sealed artifact.

## What works

- `get_observation` is live and phase-unrestricted (`src/farmbench/tools/registry/observe.ts#observeToolEntries`, order 0, `phase: '*'`). Its handler calls `buildObservation(state, …)` and adds seeded rumours (`observe.ts:256-272`), so the agent has a rich, deterministic view of fields, herds, cash, deadlines and alerts.
- Schema fallbacks are live: `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` / `#toolArgSchema` are consumed by `src/farmbench/tools/registry.ts:238-243,338-342`, so native tool-callers can send real arguments (`lat.md/tool-domains.md#Schema fallbacks`).

## What is broken or missing for an AI agent

**No hash is surfaced.** `src/farmbench/engine/observe.ts#Observation` (line 444) has no `stateHash` field and no hash-named key at all; `get_observation` returns only `buildObservation` + `rumours` (`observe.ts:256-272`). The agent cannot see the canonical state hash before or after an action, so it cannot observe the very chain the benchmark claims to seal.

**No replay/manifest tool exists.** A scan of `TOOL_REGISTRY` filtered for `hash|replay|manifest|verify|frame|seal` returned only `get_observation`, `verify_field`, `verify_task`, `verify_ecosystem_credits`, `get_season_manifest`. `get_season_manifest` (`src/farmbench/tools/registry/foundation.ts#foundationToolEntries`, `action: 'get_manifest'`) returns a *season* manifest bundle by season id, not a run state hash or replay frame, and returns `NOT_FOUND` unless a season was committed (`lat.md/season-workflows.md#Manifests and sealing`). The CLI offers `replay <dir>`, `timeline <dir>`, `verify-run <dir>` but no operator command prints a live state hash.

**Probe evidence (seed 1):** `buildObservation(createRun({seed:'1'}).state)` produced keys `[activity, alerts, allowExternalLabor, capacity, cashCents, cashFlow, contractor, crewHint, crewHired, date, day, deadlines, domains, fieldCount, fields, finance, herds, noticeCount, notices, opportunities, pendingInputs, phase, readiness, reputation, tax, tick, workOrderCount, workOrderIds, workOrders, yearIndex]` — `hasHashKey:false`, `hasStateHash:false`.

## Fix

1. Add `readonly stateHash: string` to `Observation` and populate it in `buildObservation` with `stateHash(state)` from `src/farmbench/engine/facade.ts#stateHash` (and keep a `navSnapshot`-like fast path for callers that do not need a hash).
2. Add a read-only `get_run_integrity` tool to `src/farmbench/tools/registry/observability.ts#observabilityToolEntries` returning `{ stateHash, catalogHash, frameCount, manifestSealed, lastVerified }` so the agent can assert hash transitions through the same dispatcher it uses for farming.
3. Add a `farmbench state-hash [--seed 1]` CLI command that prints the live canonical hash, and link the new fields from `lat.md/tools.md#Observations`.

See finding F6 in [findings-and-fixes.md](findings-and-fixes.md).
