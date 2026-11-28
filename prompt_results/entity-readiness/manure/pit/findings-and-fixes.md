# Findings and fixes — manure pit (`pit`)
Ranking: Critical 0, High 0, Medium 1, Low 0.
Every finding is **source-verified** against current `src/`; none is runtime-probed. No source, test, catalog, config or `lat.md/` file was modified.

## Now-fixed items (dated findings resolved by current source)
### FIXED — advanceManureStorageNight is live and the "dead helper" guardrail is stale
- **Evidence (source-verified):** `advanceManureStorageNight` is imported and called in `finance-system.ts:53,147` and moves the pit balance nightly; `manureStorageSafe` is live via `tools/registry/manure.ts:595` and `manureReconciliation` has multiple live callers. The dated "advisory-only/dead" premise is resolved (dual authority is the residual F-09).
- **Classification:** source-verified. No source fix required; dated packs must be regenerated, not re-graded as open defects.

### FIXED — Pit constants and compliance deadlines are live
- **Evidence (source-verified):** `MANURE_STORAGE_KINDS.pit.overflowFineCents=12_000` (`manure-storage.ts:85`), `MANURE_PROVISIONAL_CENTS_PER_KG=1.2` (570, pit 275), `MAX_MANURE_FACILITIES=12` (101), `COMPOST_TURNS_REQUIRED=3`/`CURE_DAYS=60`/`FINISHED_SHARE=0.55` (94-96), `MMP_ANIMAL_UNIT_THRESHOLD=500`/`MMP_INITIAL_FILING_FEE_CENTS=25_000` (`manure-management.ts:12,14`).
- **Classification:** source-verified. No source fix required; dated packs must be regenerated, not re-graded as open defects.

### FIXED — Application setbacks and winter-spread gates are live
- **Evidence (source-verified):** `manure-application.ts#MANURE_SETBACK_M` (560) with water/well 30 m and house 90 m and `#manureSetbackCheck` (612-673); `#manureWinterSpreadAssessment` and `soil-amendments.ts#applySoilAmendment` are live. Dated "report-only spread" claims are resolved.
- **Classification:** source-verified. No source fix required; dated packs must be regenerated, not re-graded as open defects.

## Open findings
### F-09 — Nightly manure fill reads the reconciliation helper rather than dailyManureKg; two helpers are in fact live [Medium]
- **Evidence (source-verified):** `manure-storage.ts#advanceManureStorageNight` (450-472, live via `finance-system.ts:147`) fills each facility from `manureReconciliation(state).fillKg / facilityCount` (461), not `dailyManureKg` (419, used by the status read at `tools/registry/manure-storage.ts:78`). Contrary to the prompt guardrail, both `waste-system.ts#manureStorageSafe` (live at `tools/registry/manure.ts:595`) and `#manureReconciliation` have production callers. The residual issue is a dual authority for generation and display.
- **Exact fix:** Make `herdManureKg` the single generation authority used by both the Night fill and the status read, documenting `dailyManureKg` as a display projection, or consolidate the two helpers.
- **Symbol targets:** engine/manure-storage.ts#advanceManureStorageNight/#dailyManureKg/#herdManureKg; engine/waste-system.ts#manureStorageSafe; engine/finance-system.ts
- **Positive regression scenario:** The nightly mass added equals the status readout's daily generation times the number of days, and a second Night pass does not double-fill.
- **Negative regression scenario:** With no herd and no haul the fill is zero and the facility balance is unchanged; an overflow posts one fine and one notice.
