# Stage 12 — Profit, invariants and repeatability

Status: **technical support partial; economic viability not established**. The quote/booking/settlement guard paths exist and the seed-addressed pool makes repeat runs deterministic in source, but the central booked-enablement loop is blocked for a no-rig farm (F0) and no fixed-seed 365-day run was authorised or executed.

## Evidence matrix

| Field | Evidence | Class |
|---|---|---|
| Deterministic pool | `contractorPoolCrewDays` keys `uniform` on seed, `'contractors'`, `yearIndex*365 + weekIndex*7`, and `rngPhaseCoordinate(yearIndex, 'Morning', service, weekIndex.toString())`; identical inputs reproduce identical pools | source-verified |
| Deterministic share | `contractorBookedShare` uses the same keyed coordinate (index 1) and a Gaussian around `PEAK_WEEK.spraying = 16` with `SEASON_SPREAD_WEEKS = 3` | source-verified |
| Standing persistence | Score lives in `state.reputation.counterparties.contractor`; a second booking reads the updated score through `contractorContext` | source-verified |
| Quote persistence | Quote history is derived, not persisted; each read re-derives from seed/state. There is no tradeable history/ledger entry for quotes | source-verified |
| Guard: peak starvation | `bookContractor` returns `CONTRACTOR_UNAVAILABLE` non-destructively when capacity is short; no cash or capacity is created | source-verified |
| Guard: immediate use | Productless `hire_contractor service:spraying` returns `ENABLING_TOOL_REQUIRED` naming `spray_field`; no field effect | source-verified |
| Guard: PHI/pollinator | `spray_field` applies `checkStandardSprayBlocks` and `applySprayLabelChecks`; blocks leave the booking in `scheduled` for retry/cancel | source-verified |
| Guard: 0% capacity | `contractorRate` throws `CONTRACTOR_UNAVAILABLE` at 0% (guarded in quote surfaces); `bookContractor` refuses | source-verified |
| Guard: wrong phase | `hire_contractor` is M/A/E; the dispatcher refuses other phases | source-verified |
| Guard: cancellation | `cancel_contractor_booking` charges 25% and −3 standing; no field effect | source-verified |
| Guard: bad booking id | `spray_field` does not validate the id; the real booking later forfeits (F4) | source-verified |
| Booked fulfilment | Requires an owned sprayer/operator; the contractor crew-days are not bound (F0), so the nominal loop cannot reach settlement for a no-rig farm | source-verified |
| Tick/year boundary | Due comparison uses absolute day `(dueYearIndex ?? clock.yearIndex)*365 + dueDay`; next-year bookings carry `dueYearIndex`; core `scheduled`/`ledger` persist | source-verified |
| Fixed-seed 365-day run | No runtime probe executed. The proposed probe frame is in the README (`audit-custom-spray-001`, standard defaults, 365 days). Neither a reference profit nor one seed establishes this service's profitability | not re-probed |

## Trace

| Layer | Detail |
|---|---|
| Public tool/action & schema | Full public surface traced in stages 1–11: `hire_contractor`, `cancel_contractor_booking`, `spray_field`, `get_machinery_status`, `get_contractor_market`, `get_shared_market`. |
| Registration / availability predicate | Phase/state gates enumerated in stage 1/4. |
| Handler | `hireContractorToolEntry`; `spray_field`; `settleDueContractorBookings`. |
| Engine mutation | `state.scheduled` (booking), `fields` (spray effect), `ledger`/`finance` (settlement), `reputation` (standing). |
| Scheduler / Night caller | `createSchedulerSystem` / `runNightDomainPasses` → `settleDueContractorBookings`; deterministic order in `CANONICAL_SYSTEM_ORDER`. |
| Persisted state & invariants | `assertStateInvariants` every tick (or Night close); `assertScheduledItems` for scheduled rows; `assertNoticeStableIdReemission`; ledger balance. |
| Observation / alert | `buildObservation` contractor block; `CONTRACTOR_UNAVAILABLE`/`CONTRACTOR_BOOKING_FORFEITED`/`CONTRACTOR_BOOKING_SETTLED` notices; no spraying booking alert (F3). |
| Ledger / NAV settlement | `scoreFarmRun` computes opening/terminal NAV including cash, liabilities and growing-crop value; `contractor_expense` reduces cash; a pending booking is a liability in `outstandingObligationsCents`. |
| Exact source symbols | `engine/contractor-capacity.ts` pool/share/quote/book helpers; `engine/coop-system.ts#settleDueContractorBookings`, `#boundSprayApplication`; `engine/crop-operations.ts#applySprayWorkOrder`; `engine/ledger.ts#postLedgerEntry`; `engine/scoring.ts#scoreFarmRun`, `#outstandingObligationsCents`; `engine/state/invariants.ts#assertStateInvariants`; `engine/observe.ts#buildObservation`. |
| Evidence class | source-verified (unless labelled not re-probed) |

## Repeatability assessment

- **Technical loop:** The quote → book → settle path is deterministic and guard paths fail safely in source. However, the actual `spray_field` fulfilment of a booked window requires an owned rig (F0) and a booking reaching due Night without a completed bound application is forfeited immediately (F10). A repeat run with the same seed reproduces the same capacity/price traps; it does not repair the missing enablement binding.
- **Economic viability:** Not established. The 900¢/acre base and the quadratic rate are published constants, not an observed farm margin; a 365-day run could only be assessed with an authorised fixed-seed dispatcher probe. Without one, this report must not claim profit or loss.
- **Second cycle:** Source supports a second booking in a later week/year (per-year pool key, next-year booking year index), but the same F0 blocker applies. No evidence was gathered on pool reseeding after a completed season because no run was executed.
- **Guard failures that fail safely:** peak starvation, wrong phase, below-quote offer, productless immediate use, 0% capacity, and external-labour disabled all return non-destructive codes. The one unsafe guard is the rejected `bookingId` discovery at Night after chemical consumption (F4).
