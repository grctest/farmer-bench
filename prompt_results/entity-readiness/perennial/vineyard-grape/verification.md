# Verification record — Grape vineyard block

## Method

Source-first re-derivation: `TOOL_REGISTRY` → schema export → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → engine → Night/agronomy → observation → ledger/NAV → invariants, plus caller search for named helpers. Non-test `lat.md/*.md`, root `README.md`, `CHANGELOG.md` read first.

Persona (analytical): seed `audit-batch-044`, ruleset `standard`, standard opening, 365-day horizon + replay. Evidence **source-verified** = current `src/` (HEAD `b170effb`, 2026-11-28 mtimes); **committed-artifact** = prior pack IDs only; **runtime-probed = none**.

## Evidence classes

| Class | Used for |
|---|---|
| source-verified | Constants, schemas, handlers, callers, invariants, arithmetic |
| source-verified (arithmetic) | Bearing-age horizon proof and factor limits |
| committed-artifact | Prior pack IDs only |
| Historical | P-01, P-02, P-03, P-04 — retained with resolution proof |
| runtime-probed | **None** |

## Key re-verification results

- **P-02 fixed:** `engine/perennial-blocks.ts:453` score clamp.
- **P-03 fixed:** `tools/registry/perennial-blocks.ts:203` `crop_id`.
- **P-04 disclosed:** `tools/registry/perennial-blocks.ts:89-107,472`.
- Open docs drift: P-05 (`:179-181`), P-06 (`:668,706`), P-08 (`finance/household-night.ts:25-33`).
- P-07 horizon proof: `engine/perennial-blocks.ts:476-477`; disclosure `:495-498,556-572`.
- Catalog exclusion: no grape in `catalog/schemas.ts#CROP_IDS`.
- Provisional tag only strawberry (`:514-527`).

## Checks deliberately not run

`bun test`, check chain, live model providers, dispatcher probes (no authorization). No runtime success claimed.

## Summary

Verdict **Partially functional**; 3 open Low doc/symbol findings; 4 now fixed; grape cannot bear in 365 days; economic viability not established.
