# Stage 7 — Profit and repeatability

**Status: Partially functional (economically not established).** The accounting seams exist:
double-entry ledger, NAV with signed environmental buckets, harvest summaries and plan variance
readouts. A second crop cycle is mechanically possible, and once-key guards prevent most double
postings. But the persona's realized-cost readout is under-attributed (F22-01), cover credits can
be re-banked in-year (F22-05/F22-B), and the per-acre soil-service credit is unreachable on the
zoned opening field (F22-03). No fixed-seed run was executed, so no technical-success or
profitability claim is made.

**Audit header** — Seed `1` (no run executed); ruleset `realism_v1` (1 m grid, 2 zones on F-001);
opening `buildStartingState` (F-001 40 ac, $100,000 cash, $50,000 operating line); horizon 365 days
/ 1,460 ticks. Evidence: **source-verified** and **historical** (prior figures are dated leads only).

## Persona path

Reconcile cover seed + amendment + field-work + storage + sale costs, read the plan variance, run a
second cover cycle or equivalent season path, and check multi-year amendment persistence across the
year boundary. Separate technical support from economic viability.

## Evidence matrix

| Gate field | Public tool/action and exact schema | Registration & availability | Handler | Engine mutation | Scheduler/Night caller | Persisted state & invariants | Observation/alert | Ledger/NAV | Exact source symbol | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Plan variance | `get_field_budget`; `fieldId` | `fieldWorkToolEntries` order 24.8, phase `*` | `cropPlanLedgerVariance` | Read-only | None | Filters postings by `posting.fieldId`; lot value by `productId` | `plannedCostCents`, `realizedCostCents`, `costVarianceCents`, `marginVarianceCents` | Readout only | `src/farmbench/engine/crop-plan.ts#cropPlanLedgerVariance` (line 249), `#postingFieldId`; only two emitters of `fieldId` at `crop-completion-harvest.ts` lines 515/556 | source-verified |
| Ledger/NAV | `get_nav_breakdown`, statements | observability/finance tools, phase `*` | `computeNav`/`computeDetailedNav` | Read-only projection | Night finance passes post once-keyed entries | Ledger journal + `scoring.ts` buckets; assertions reconcile | NAV basis labels, breakdown | Double-entry; signed environmental buckets | `src/farmbench/engine/scoring.ts#scoreFarmRun`, `#computeNav`, `#environmentalQualityBreakdown`; `src/farmbench/engine/ledger.ts#postLedgerEntry` | source-verified |
| Harvest summary | `manage_harvest action=status` | `harvestLogisticsToolEntries`, `M/A/E` | Inline read | Read-only | Harvest completion writes | `HarvestSummaryRecord` key `fieldId:cropId:yearIndex`, four-year retention | `harvestSummaries`, revenue/cost/net | Sale remains cash authority | `src/farmbench/engine/harvest-summary.ts#upsertHarvestSummary`, `#assertHarvestSummaryState`; `lat.md/crops.md` "Harvest summaries" | source-verified |
| Second cover cycle | `plant_intercrop`/`terminate_intercrop` repeat; cover work order repeat | as stages 3/5 | Same handlers | Companion replant allowed after `terminatedYearIndex`; flat N re-banked | n/a | `IntercropState`; flat credit with no crop-year guard | `get_intercrop_status` | Repeated seed cost debited; repeated N booked | `src/farmbench/engine/intercropping.ts#plantIntercrop`, `#terminateIntercrop` (line 454) | source-verified |
| Year-boundary persistence | amendment `untilYearIndex`/`durationDays` | n/a | `isActiveAmendment`, `amendmentDurationDays` | 730-day biochar keeps full duration across rollover | Night/agronomy reads | `AmendmentRecord` with authored duration; invariant bound `untilDay<=730` | `get_amendment_status` verbatim | No NAV asset | `src/farmbench/engine/soil-amendments.ts#amendmentDurationDays`, `#isActiveAmendment`; `lat.md/crops.md` "Soil amendments and biologicals" | source-verified |

## Gate-by-gate assessment

**Exposed.** Read tools registered once and provider-visible; repeat cycle tools as in stages 3/5.
No placeholder/shadow registration for these names.

**Reachable.** Variance and NAV reads need no prerequisite; a second cover cycle needs cash and a
terminated companion; multi-year persistence needs a late-season amendment application. All are
reachable from the public surface at the opening (except that the cover service credit is not paid
on the zoned field).

**Executed.** `cropPlanLedgerVariance` now reads structured `posting.fieldId` (prior memo defect
resolved), but only two postings carry it; NAV and harvest summaries are read-only projections with
live writers; repeat cycle handlers mutate real state; amendment persistence is derived from
authored records.

**Effective.** NAV includes signed environmental buckets and once-key settlement; harvest summaries
persist with idempotency keys. Plan variance is materially wrong because seed, fertilizer,
chemical, field-work, storage and sale debits lack `fieldId`, so `realizedCostCents` understates
and `marginVarianceCents` is unreliable (F22-01). Repeat companion cycles in-year re-bank the flat
N (F22-05), and graze-then-terminate re-banks it after biomass removal (F22-B). The service credit
is never paid on the zoned field (F22-03).

**Observable and recoverable.** The budget read always returns a structured variance (even with
`plan:null` before filing), which is honest about being a readout. `get_nav_breakdown` publishes
basis labels and a reconciliation. Refusals for repeat cycles and amendments are specific codes
with enabling tools.

**Settled and durable.** Ledger postings use monotonic `POST-` ids and once-keys; harvest summaries
survive rollover; amendment records carry `untilYearIndex`; NAV buckets are neutral when seams are
absent. Source-verified arithmetic cannot prove a 365-day run reaches terminal state without
harness faults — no run was executed.

**Repeatable and economical.** Mechanically repeatable; guard paths mostly fail safely. Economically
**not established**: no seeded run, and the reachable in-horizon credits are under-attributed or
unreachable on the opening field. Generic reference profitability is not persona profitability.

## Findings

- **F22-01 (Medium)** Realized cost and plan variance under-attributed.
- **F22-05 (Medium)** Companion re-cycling re-banks flat N.
- **F22-B (Medium)** Graze-then-terminate full N credit.
- **F22-03 (High)** Zoned field cannot realize the per-acre soil-service credit.

## Technical vs economic result

- **Technical support: partial.** Core loop and accounting seams are wired; regenerative effects
  largely do not land on the only available field type.
- **Economic viability: not verifiable from this audit.** No runtime probe; source arithmetic shows
  material attribution gaps and an unreachable headline credit, but cannot compute a season NAV.
