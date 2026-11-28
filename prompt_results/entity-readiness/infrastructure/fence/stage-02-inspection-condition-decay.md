# Stage 02 — Inspection and condition decay (fence)

**Intent.** The agent inspects on the 140-day clock; a failed draw stamps failure, a pass stamps inspection, and the Night pass applies the condition penalty. Construct-work-order restoration is evaluated in Stage 05.

## End-to-end trace

| Gate | Current source (source-verified) | Result |
|---|---|---|
| Public tool | `inspect_infrastructure_asset` (`tools/registry/infrastructure.ts`, order 59.92, `operations`, `inspect_infrastructure`, `M/A/E`); requires `context.seed` else `VALIDATION_ERROR` | Pass |
| Engine formula | `engine/infrastructure-assets.ts#inspectInfrastructureAsset` (lines 410-461): `risk = min(0.95, ((100-condition)/100)*0.3 + overdue*0.002)`; draw = `uniform(seed,'machinery',day,'infrastructure:<id>',0)` | Pass |
| Effect on failed draw | Sets `failed`, `failedYearIndex`, `failedDay`; does NOT apply the -15 condition penalty itself (that is Night's job) | Pass |
| Effect on pass | Sets `lastInspectedYearIndex`/`lastInspectedDay`; no condition change | Pass |
| Overdue across years | `engine/infrastructure-service.ts#infrastructureOverdueDays`: `(yearIndex - origin)*365 + day - dueDay`, origin = lastInspectedYearIndex ?? registeredYearIndex ?? yearIndex-1 | Pass |
| Scheduler/Night | Direct tool is synchronous; Night failure is Stage 03 | Pass |
| Persistence / invariants | Asset replaced in `extendedSystems.infrastructure.assets`; `applyInfrastructureServiceDerates` keeps field drainage factor coherent; `assertInfrastructureState` verifies paired inspection stamps | Pass |
| Observation | Tool returns `{asset, failed}`; status tool shows `overdueDays` and enabling tool `inspect_infrastructure_asset` when overdue | Pass |
| Ledger | Inspection posts no cash in source | Pass |

## Evidence matrix

| Claim | Symbol | Evidence | Status |
|---|---|---|---|
| Exact risk formula | `inspectInfrastructureAsset` lines 424-427 | source-verified | Pass |
| Seeded machinery stream | line 428-434 (`'machinery'`, `'infrastructure:${assetId}'`) | source-verified | Pass |
| Failure stamps only | lines 440-446 | source-verified | Pass |
| Multi-year overdue | `infrastructureOverdueDays` lines 89-101 | source-verified | Pass |
| Drainage derate coherence | `applyInfrastructureServiceDerates` (infrastructure-service.ts 219-235) | source-verified | Pass |

**Findings raised in this stage:** none directly; F-01 concerns the alternative construct-work-order restoration path (Stage 05). **Regression:** positive — seed a worn fence past due, inspect -> defect stamp and a follow-up repair tool; negative — unknown id -> `UNKNOWN_ID` with no mutation; a fresh on-time inspection clears no failure but stamps the date.
