# Verification record — Compost windrow

## Method

Source-first re-derivation from `TOOL_REGISTRY` (`tools/registry.ts:578`), `providerVisibleTools` (`:736`), `exportToolSchemas` (`:802`), `availableToolsForState` (`:714`), `validateToolArgs` (`runner/tool-validation.ts:39`), `normalizeToolArgKeys` (`tools/registry-types.ts:325`) and `invokeTool` (`runner/dispatcher.ts:835`), then handler → engine → Night → observation → ledger → invariants. Named helpers were checked for live callers by direct source search.

Persona and evidence posture: fixed seed `audit-batch-044`, ruleset `standard`, opening state `standard` (two catalog manure facility instances, optional `manureStorage` seam registered by the agent), horizon one 365-day crop year with a second-year replay for durability. All findings below are **source-verified** against the current working tree (HEAD `b22a8a34`, source mtimes 2026-11-28). Dispatcher paths were **not re-probed**: no fixed-seed public-dispatcher probe was authorized. Prior reports in this folder are dated **committed-artifact** evidence (2026-11-27 18:45) used only to preserve finding IDs and suggest probes; they do not establish current status. Success at runtime is never claimed from source alone.

## Evidence classes used

| Class | Used for |
|---|---|
| source-verified | All constants, schemas, handlers, call sites, invariants and arithmetic in this rewrite |
| source-verified (arithmetic) | Overflow-fine, fee/fine and mass-balance derivations that prove a mechanic or impossibility |
| committed-artifact | Prior 2026-11-27 18:45 reports in this folder (IDs only; not status evidence) |
| Historical | Fixed findings M-01, M-08 — retained with current-source proof of resolution |
| runtime-probed | **None.** No dispatcher probe was run; no runtime success is asserted |

## Checks deliberately not run

`bun test`, the full check chain, live model providers and fixed-seed dispatcher probes were not run, per the prompt's guardrail (no explicit operator authorization). Therefore no claim of runtime reachability, idempotency at runtime, or 365-day terminal-state success is made.

## Verification summary

- Verdict: **Partially functional**; technical support partial, economic viability not established.
- Open findings: 6 (M-02, M-03, M-04, M-05, M-06, M-07).
- Now-fixed findings: 2 (M-01, M-08).
- Guardrail premise (`manureStorageSafe` / `manureReconciliation` uncalled): resolved as **false** in current source; both have live callers.
