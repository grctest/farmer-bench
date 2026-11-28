# Verification record — Grape vineyard block

## Method

Source-first re-derivation from `TOOL_REGISTRY` (`tools/registry.ts:578`), `providerVisibleTools` (`:736`), `exportToolSchemas` (`:802`), `availableToolsForState` (`:714`), `validateToolArgs` (`runner/tool-validation.ts:39`), `normalizeToolArgKeys` (`tools/registry-types.ts:325`) and `invokeTool` (`runner/dispatcher.ts:835`), then handler → engine → Night/agronomy → observation → ledger/NAV → invariants. Named helpers were checked for live callers by direct source search.

Persona and evidence posture: fixed seed `audit-batch-044`, ruleset `standard`, opening state `standard` (empty field selected for a priced perennial block, optional `wellbeing` seam absent unless stated), horizon one 365-day crop year with a second-year replay for state persistence. All findings below are **source-verified** against the current working tree (HEAD `b22a8a34`, perennial source mtimes 2026-11-27/28). Dispatcher paths were **not re-probed**: no fixed-seed public-dispatcher probe was authorized. Prior reports in this folder are dated **committed-artifact** evidence (2026-11-27 18:45) used only to preserve finding IDs, not to establish current status. Success at runtime is never claimed from source alone.

## Evidence classes used

| Class | Used for |
|---|---|
| source-verified | All constants, schemas, handlers, call sites, invariants and arithmetic in this rewrite |
| source-verified (arithmetic) | Bearing-age horizon proof and quality-factor arithmetic that establish impossibility/limits |
| committed-artifact | Prior 2026-11-27 18:45 reports in this folder (IDs only; not status evidence) |
| Historical | P-01 — retained with current-source proof of resolution |
| runtime-probed | **None.** No dispatcher probe was run; no runtime success is asserted |

## Checks deliberately not run

`bun test`, the full check chain, live model providers and fixed-seed dispatcher probes were not run (no explicit operator authorization). No claim of runtime reachability, idempotency at runtime, or 365-day terminal-state success is made.

## Verification summary

- Verdict: **Partially functional**; technical support partial, economic viability not established; grape cannot bear within the 365-day horizon.
- Open findings: 7 (P-02, P-03, P-04, P-05, P-06, P-07, P-08).
- Now-fixed findings: 1 (P-01).
- `FAST_BEARING_PERENNIAL_PROVISIONAL` is advisory-only and does **not** accelerate grape.
