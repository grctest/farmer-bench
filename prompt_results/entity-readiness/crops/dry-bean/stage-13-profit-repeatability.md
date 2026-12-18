# Stage 13 — Profit, invariants and repeatability

**Result:** settlement/durability source-supported; **economic viability not verifiable** (no runtime probe). Evidence class: source-verified (static) for mechanics; **historical** for any prior profitability claim.

## Gate assessment

| Gate | Verdict | Basis |
|---|---|---|
| Exposed | pass | Cost/ledger/NAV and channel tools visible. |
| Reachable | pass | All cost inputs satisfiable from opening state. |
| Executed | pass | `runTick` runs systems and `assertStateInvariants` after every tick. |
| Effective | pass | Ledger, receivables, inventory and NAV are updated by real postings. |
| Observable/recoverable | pass | NAV buckets, notice codes, enabling tools published. |
| Settled/durable | pass (source) | Snapshots survive tick/phase/year boundary; invariants asserted. |
| **Repeatable/economical** | **not verified** | No fixed-seed 365-day dry-bean run executed; costs and realised revenue cannot be reconciled at runtime here. |

## Complete trace

| Attribute | Current reality | Exact source symbol | Class |
|---|---|---|---|
| Public tool/action + schema | finance/ledger/insurance/custom-hire tools, `get_nav`/observation | `tools/registry/finance.ts`, `insurance.ts`, `machinery/hire-contractor.ts`, `observability.ts` | source-verified |
| Registration/availability | domain/state predicates; cash/credit gates | `tools/registry.ts:1054–1088` | source-verified |
| Handler | costs posted via `postLedgerEntry`; sale proceeds split cash/receivable | `ledger.ts#postLedgerEntry:150`; `market-sale-paths.ts#settledLotPriceCents:476` | source-verified |
| Engine mutation | 4 phases/day, 365 days; systems mutate state then `assertStateInvariants` | `tick.ts#runTick:83–119` | source-verified |
| Scheduler/Night caller | Night systems (market/storage/finance) run inside the tick system chain | `tick.ts:102–104`; `market-system.ts` | source-verified |
| Persisted state/invariants | summary invariants every tick, full invariants on default validation | `tick.ts:109–117`; `invariants.ts#assertStateInvariants:127` | source-verified |
| Observation/alert | `buildObservation` with NAV buckets, receivables, inventory, alerts | `observe.ts#buildObservation:4013`; `observe-views.ts:4494,4896` | source-verified |
| Ledger/NAV settlement | NAV = inventory lot values + receivables + other buckets; holding + forced-liquidation marks | `scoring.ts#scoreFarmRun:1291`, `:771–773,811,840` | source-verified |
| Exact symbols | `runTick`, `buildObservation`, `postLedgerEntry`, `scoreFarmRun`, `assertStateInvariants` | `tick.ts:83`; `observe.ts:4013`; `ledger.ts:150`; `scoring.ts:1291`; `invariants.ts:127` | source-verified |

## Evidence matrix

| Claim | Source symbol | Class | Status |
|---|---|---|---|
| Seed (105,000), N (40 lb), lime, crop protection, fuel, drying <35 °C, freight, insurance, custom work are all chargeable | `dry_bean.json:33–43,103`; `dry_bean.json` inputs via `tools/registry/inputs.ts`, `machinery/hire-contractor.ts`, `insurance.ts`, `storage.ts` | source-verified | pass (chargeable); runtime reconciliation **not done** |
| Catalog 2,000 lb × 35¢ ≈ $700/ac is advisory, not realised revenue | `observability.ts#advisoryEconomics:1732–1756` ("basis: catalog estimate; sale settles from settledLotPriceCents") | source-verified | pass — stale illustration not a profitability claim |
| Moisture dock, grade and storage spoilage move realised figure | `market-sale-paths.ts:665–680`; `crop-quality.ts#dryBeanDockCentsPerLb:2247`, `#advanceStoredCropQuality:1264` | source-verified | pass |
| Three-year rotation Sclerotinia memory durable across years | `crop-quality.ts#ROTATION_INTERVAL_YEARS.dry_bean:1684`, `#rotationPathogenPressure:1722`; field history persisted | source-verified | pass (mechanism); second-season outcome **not probed** |
| Guard paths fail safely (late planting, wet harvest, overheated dryer, hot bin) | `timing-curves.ts#FINAL_PLANTING_VOID_FACTOR:1033`; `crop-quality.ts#cropQualityRefusal:2340`; `drying.ts#cropHeatDamageShare:1956`; `storage-logistics.ts#siloHeatingRisk:1039` | source-verified | pass |
| Fixed-seed 365-day run reaches terminal state without harness faults | would require a dispatcher probe | not performed | **not verifiable** |

## Findings / resolved
- DB-03 (prior Low, "no fixed-seed dry-bean economics lane") is **not re-reported as an open defect**: it is missing runtime evidence, not a source defect. Economic viability is reported as **not established**.
- Static source proves the loops exist and the safeguards are live; it cannot prove a seed-1 season is profitable. No claim of profitability is made.
