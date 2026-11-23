# Stage 4 — Dispatcher execution

## Question

Does the canonical call reach `invokeTool` and mutate real farm state (not a no-op or notice-only result)?

## Intended contract (docs)

`lat.md/tools.md#Dispatcher sessions` (13–17): `invokeTool` enforces budgets, bankruptcy gates, validation, idempotency and transcript recording per call; `lat.md/tool-domains.md#Result codes` and `lat.md/error-model.md#Tool result codes` define the status vocabulary. `lat.md/simulation.md#Phase clock` notes night-only mutation gating.

## What works

- `invokeBatch` (`src/farmbench/runner/dispatcher.ts`, called at `session.ts:821`) and `invokeTool` are the single mutation path. The dispatcher probe confirmed real handlers: `get_field_status`, `get_work_orders`, `get_observation` each returned `ok:true` on a fresh `createRun`/`createSession`.
- Canonical name enforcement is real: the renamed alias `get_observation_v2` returns `UNKNOWN_TOOL` unless translated first (probe), so a perturbed name cannot accidentally hit a handler.
- The default noop driver does exercise real state advancement: `runDispatcherNoopYears` (`dispatcher-scripted.ts:36-102`) loops `end_phase`/`end_day` until 1460 ticks and completes without error at seed 1 (smoke 4 phases; run 1460 steps).
- Idempotency and transactional batching mean a translated call with a reused `callId` cannot replay a stale result (`lat.md/tools.md#Dispatcher sessions`).

## What is broken or missing for an AI agent

- The public `run` path never feeds a translated call to `invokeTool`: `dispatcher-scripted.ts:88-98` only invokes `end_phase`/`end_day` with empty args. All the interesting mutations (planting, work orders, sales) live in handlers that the deterministic drivers do not call under a perturbation profile.
- Transcript records canonical names (`session.ts:856`), so the `_v2` alias never appears in state or alerts — this part of the contract holds; the gap is reachability, not a wrong-tool mutation.
- Environment blocker (out of scope): after probes, a concurrent agent's extra `}` in `soil-grading.ts:261-268` makes engine imports fail to parse, which would prevent any new dispatcher probe until fixed.

## Fix

1. Add a provider-free `run --driver perturbation_probe` (or reuse the scripted path) that calls `buildDayPrompt` with the chosen profile, emits scripted renamed calls, translates them through `translatePerturbedCall`, and invokes them via `invokeTool`/`invokeBatch` — making translation reachable through the public surface.
2. Assert in that driver that no argument or tool name containing the profile suffix is written into state or transcript.

## Evidence citations

`lat.md/tools.md#Dispatcher sessions:13-17`; `lat.md/tool-domains.md#Result codes:19-23`; `lat.md/error-model.md#Tool result codes:13-19`; `lat.md/simulation.md#Phase clock:7-11`; `src/farmbench/runner/dispatcher-scripted.ts#runDispatcherNoopYears:36-102`; `src/farmbench/providers/session.ts:805-807,821,856`; `src/farmbench/runner/dispatcher.ts#invokeTool`; probe fields `untranslatedResult`, `translatedResult`, `getFieldStatusOk`, `getWorkOrdersOk`, `getObservationOk`, smoke/run step counts.
