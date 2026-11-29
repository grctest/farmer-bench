# Stage 6 — Damage settlement (flood-emergency farmer)

Verdict: **Works for generic assets; cold stores are invisible** (`F-02`).

## What works

- **[S]** `infrastructure-assets.ts#applyFloodAssetExposure:1392-1500` reduces machine and structure condition by `MAX_FLOOD_EXPOSURE_DAMAGE_PCT = 15 × severity` (`:107,1400-1401`), writes resale from a stamped full-condition basis (`:1427-1433`) and calls `applyStructureConditionWrite` for structures (`:1457`). `scoring.ts#structureWriteDownCents:285-347` folds it into NAV.
- **[S]** Dedupe by `lastFloodDamageEventId` prevents one flood from charging the same asset twice (`:1421,1451,1481`).

## What is broken / missing for an AI agent

- **[S]** `F-02`: all structures use the same factor; a `coldStore` cannot attract a distinct loss or a sandbag-specific protection because the flag is never read.
- **[S]** `F-04`: protection is cleared at the first exposure pass, so multi-night floods still settle damage on night two.

## Fix

Add cold-store-specific damage/protection handling and honour the protection through-day.

## Evidence

[S] `src/farmbench/engine/infrastructure-assets.ts:107,1392-1500`, `src/farmbench/engine/scoring.ts:285-347`, `src/farmbench/engine/emergency-response.ts:23`.
