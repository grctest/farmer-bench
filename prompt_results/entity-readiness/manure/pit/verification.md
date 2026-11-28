# Verification — manure pit (`pit`)

Re-run source-only audit against CURRENT `src/`. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Evidence classes: **source-verified** (direct read of current `src/` this session), **committed-artifact** (catalog/data/*.json, README/CHANGELOG read from disk — dated evidence, not proof of current runtime), **runtime-probed** (none in this pack), **historical** (prior dated audit folders, CHANGELOG). Fixed frame for orientation only: catalog opening `yearIndex:0, day:1` (`engine/clock.ts:77`), four phases, 365-day horizon. No seed/ruleset evidence was probed, so no runtime success is claimed.

## Evidence classes used
- **source-verified:** direct reads of `src/farmbench/**` in this session (cited per claim).
- **committed-artifact:** `catalog/data/*.json`, README/CHANGELOG text and dated files read from disk; not proof of current runtime behavior.
- **runtime-probed:** none. No dispatcher probe, `bun test`, `bun run check`, or model provider was run.
- **historical:** prior dated audit folders and CHANGELOG entries; used only to locate candidate probes.

## Verified symbol inventory (current source)
- Live: `MANURE_STORAGE_KINDS`, `registerManureFacility`, `herdManureKg`, `manureReconciliation`, `dailyManureKg`, `advanceManureStorageNight` (via `finance-system.ts:147`), `haulManure`, `buildCompostPile`, `turnCompost`, `applyFinishedCompost`, `applySoilAmendment`, `manureManagementStatus`, `manureSetbackCheck`, `manureWinterSpreadAssessment`, `manureStorageSafe`, `manureAlerts`, `mmpCadenceView`, `wasteCollectionDue`.
- Residual: Night fill uses `manureReconciliation(state).fillKg / facilityCount` (461) while status uses `dailyManureKg` (registry/manure-storage.ts:78) — F-09.

## Source-derived arithmetic (not runtime)
- Pit overflow fine 12,000 c; provisional capacity 1.2 c/kg (`manure-storage.ts:85,275,570`).
- MMP threshold 500 AU, initial filing fee 25,000 c (`manure-management.ts:12,14`); compost 3 turns / 60 cure days / 0.55 finished share (`manure-storage.ts:94-96`).

## Boundaries
- No runtime probe; no claim of dispatcher reachability or 365-day terminal state.
- Economics not established; do not infer profitability from the scripted reference.
