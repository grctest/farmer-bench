# Verification - Ventilated root cellar / root store

## Method

- Source-only audit: no app run, no dispatcher probe, no live model provider, no full test suite, no full check chain (batch re-run rules).
- Design docs read: all non-test Markdown directly under `lat.md/`, focused on `crop-operations` (Hauling and storage), `crops`, `weather`, `land-water` (Farm utilities), `scheduler`, `machinery-labor`, `marketing-channels`, `finance`, `tool-catalog`, `tool-domains`, `tool-plumbing`; plus `AGENTS.md`.
- Recorded context: seed `rc-audit-2026`, ruleset `standard`, standard opening scenario, 365-day horizon. **No run executed.**

## Evidence classes

| Class | Meaning |
|---|---|
| source-verified | Read from current `src/` with file:line. |
| source-derived arithmetic | Computed from current constants/formulas. |
| committed-artifact | Not used. |
| runtime-probed | Not used. |
| historical | Prior reports only; never used for current status. |

## Where verified

- Root-store engine: `src/farmbench/engine/storage-logistics.ts` 136-330 (units, occupancy, ids, quote, funding, condition factor), 993 (overflow); `src/farmbench/engine/crop-quality.ts` 1146-1215, 1218-1590 (cellar multiplier, rot clock, Night decay); `src/farmbench/engine/agronomy.ts` 2100-2180 (Night caller, frost exposure).
- Tools: `src/farmbench/tools/registry/storage.ts` `storageToolEntries`, `findOrCreateRootStructure` 444-545, `store_root_crop` 2793+, `configure_root_store` 3201+; `src/farmbench/tools/registry/operations.ts` `build_root_storage` 527+; `machinery-repair.ts` `repairStructureToolEntries` 646-657; `structures.ts` sale 161-340.
- Infrastructure: `src/farmbench/engine/infrastructure-assets.ts` 1205-1233, 1482+, 1680-1745; `events.ts` 1190-1204.
- Observation/scoring/invariants: `observe.ts` 1569-1630, 3336; `scoring.ts` 454-490, 805-826, 1320; `state/invariants.ts` 121; `tick.ts` 87; `ledger.ts` 147.

## Environment limitations

None observed (no EIO on any path read).

## What could not be verified

- Runtime success of any tool path (not probed).
- Profitability or repeatability of a played storage year (no run).
- Whether the dispatcher exposes every action/alias as documented (schema read only).

## Reproducing the arithmetic

- Build quote: `cwt -> bu-equivalent = cwt*100/60`; quote = `bu-equivalent * midpoint(binCapitalCostCentsPerBu)`.
- Monthly loss: storability 0.95 -> 1.5%; 0.45 -> 16.5% clamped to 12%; band [1%, 12%] before condition/clamp/ventilation multipliers.
- Clamp: protected 1x, warm 1.8x, wet 2.4x, frozen 3x (`ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER`).
- NAV vs sale for a built cellar: NAV = build cost; sale = `cost * condition/100 - 3% - 15,000c`.
