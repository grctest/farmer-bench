# Stage 7 — Profit (manure / nutrient plan)

**Stage verdict:** Not verifiable.

**Scope:** reconcile filing/permit fees, storage and haul costs, overflow/runoff penalties, nutrient value and yield against terminal NAV; repeat a storage-application-compost cycle and cross a year boundary.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` | source-verified | Manure/finance tools provider-visible. |
| Provider schema / aliases | `src/farmbench/tools/input-schema-fallbacks.ts` | source-verified | Keys exposed. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified | Settlement routes. |
| Handler | `src/farmbench/tools/registry/manure-storage.ts`, `src/farmbench/tools/registry/compliance.ts` | source-verified | Physical + filing handlers. |
| Engine mutation | `src/farmbench/engine/manure-storage.ts#advanceManureStorageNight`, `src/farmbench/engine/manure-application.ts`, `src/farmbench/engine/compliance.ts#sweepMmpDeadlines` | source-verified | Night mutation. |
| Scheduler / Night caller | `src/farmbench/engine/finance-system.ts#createFinanceSystem` | source-verified | Night order. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants-extra.ts#assertManureStorageState`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified | State bounded. |
| Observation | `src/farmbench/engine/manure-storage.ts#manureAlerts` | source-verified | Fill/cured only. |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav`, `docs/reference/scripted-year-baseline.json` (committed-artifact) | source-verified / committed-artifact | Published seed flags checked bidirectionally. |

## Positive path

Registration cost, overflow fines and haul revenue post through `postLedgerEntry`; compost nutrients and field yield settle through `applySoilAmendment`; NAV recomputes from canonical buckets. The committed reference verifies published `profitable` flags against recomputed profit (committed-artifact, not recomputed here).

## Negative / guard path

No fixed-seed season was executed, so no manure-persona terminal NAV is observed. The committed reference leaves seed 1 unprofitable, no MMP compliance band exists, MF-01 prevents fees/penalties from ever arising, and MF-05's flat haul pricing distorts export economics. Economic viability is not demonstrated.

## Findings

- MF-02 (High): no manure/MMP profitability band; committed seed 1 unprofitable — [findings-and-fixes.md](findings-and-fixes.md).
