# Verification record — Apple orchard block

## Method

Source-first re-derivation: `TOOL_REGISTRY` → schema export → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → Night/agronomy → observation → ledger/NAV → invariants, plus a caller search for every named helper. Design docs (non-test `lat.md/*.md`, root `README.md`, `CHANGELOG.md`) read before findings were re-derived.

Persona (analytical): seed `audit-batch-044`, ruleset `standard`, standard opening, 365-day horizon + replay. Evidence **source-verified** = direct read of current `src/` (HEAD `b170effb`, `perennial-blocks.ts` 2026-11-28 18:46); **committed-artifact** = prior 2026-11-27 pack (IDs only); **runtime-probed = none**.

## Evidence classes

| Class | Used for |
|---|---|
| source-verified | All constants, schemas, handlers, call sites, invariants and arithmetic |
| source-verified (arithmetic) | Bearing-age horizon proof and quality-factor limits |
| committed-artifact | Prior pack IDs only |
| Historical | P-01, P-02, P-03, P-04 — retained with current-source proof |
| runtime-probed | **None** |

## Key re-verification results

- **P-02 fixed:** `engine/perennial-blocks.ts:453` clamps stored score to ≤1.
- **P-03 fixed:** `tools/registry/perennial-blocks.ts:203` handles `crop_id`.
- **P-04 disclosed:** `tools/registry/perennial-blocks.ts:89-107,472`.
- Open docs drift: P-05 (`:179-181`), P-06 (`:668,706`), P-08 (`finance/household-night.ts:25-33`; `scoring.ts` NAV).
- P-07 horizon proof: `engine/perennial-blocks.ts:476-477`, disclosure at `tools/registry/perennial-blocks.ts:495,498,556-572`.
- Catalog exclusion: no apple in `catalog/schemas.ts#CROP_IDS`.
- Provisional tag only for strawberry (`engine/perennial-blocks.ts:514-527`).

## Checks deliberately not run

`bun test`, full check chain, live model providers, fixed-seed dispatcher probes (no explicit operator authorization). No runtime success claimed.

## Summary

Verdict **Partially functional**; 3 open Low doc/symbol findings; 4 now fixed; apple cannot bear in 365 days; economic viability not established.
