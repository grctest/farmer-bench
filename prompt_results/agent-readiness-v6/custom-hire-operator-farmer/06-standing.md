# 06 Standing

## Context record

- Evidence re-derived: 2026-12-28 (source-only).
- Seed: not re-probed; code default `farmbench`; shipped persona seed `scenario-custom-hire-operator`.
- Ruleset: `realism_v1`.
- Opening scenario: `custom-hire-operator-year` (`runner/scenario-library.ts:93-101`).
- Horizon: 365 days × 4 phases.
- Evidence classes: **source-verified**.

## Standing authorities

- `adjustReputation(state, counterpartyId, delta, reason, clock)` — `engine/reputation.ts:196` — clamped 0..100, writes `score`, `defaults`, `violations`, `lastUpdateYearIndex`, `lastUpdateDay`, `lastReason` on `state.reputation.counterparties[id]`. Regulator losses are day-deduped by violation mark.
- `adjustNeighbourStanding(state, neighbourId, delta, clock)` — `engine/community.ts:553` — clamps `neighbour.standing`, updates `lastInteractionYearIndex/Day`; **no-op for an unknown neighbour id** (returns state unchanged).
- `postCustomWorkStanding(state, clientId, neighbourId, +1, reason, clock)` — `engine/community.ts:752` — `adjustReputation(clientId, +1)` + `adjustNeighbourStanding(neighbourId, +1)`.
- `applyCustomWorkStandingHit(state, clock, clientId, hit, reason)` — `engine/finance.ts:219` — `adjustReputation(COUNTERPARTY.contractor, -hit)` + `adjustNeighbourStanding(canonical client, -hit)`.
- `recordCustomWorkSale(state, revenue, evidenceId?)` — `engine/finance.ts:264` — once-keyed `custom_work_settled:<evidenceId>`; adds contractor +1 (`recordSaleReputation`, `engine/reputation.ts:252`, +2 when revenue ≥ 50,000).
- `reputationPriceMultiplier` (`:103`) 0.95–1.05; `reputationTermsMultiplier` (`:109`) 0.90–1.10. Neither is consulted by the custom-job market (see below).
- Contractor pool allocation from contractor standing: `contractorAllocationFactor` = `0.8 + score/250` (`engine/contractor-capacity.ts:552`), `reputationAdjustedContractorCapacityPct` (`:566`). Standing changes **capacity priority, never the rate** — `bookContractor` prices from the unadjusted `quote.remainingCapacityPct` (`:425-430`).

## Path-by-path standing effect

| Outcome | Path | Durable effect | Evidence |
|---|---|---|---|
| Timely custom job | `acceptCustomJob` → `customJobStanding` (`custom-job-market.ts:178`) | neighbour `+1` (standing + `neighbour:<id>` reputation), contractor `+1` via `recordCustomWorkSale(state, 0, workOrderId)` | source-verified |
| Late custom job | `customWorkStandingHit(daysLate, true) = min(25, 5×daysLate)` → `applyCustomWorkStandingHit` | contractor `−hit`, neighbour `−hit` | source-verified |
| Failed custom job | `customWorkStandingHit(days, false) = 30` → `applyCustomWorkStandingHit` | contractor `−30`, neighbour `−30` | source-verified |
| Job accepted after the offer deadline | `derivedLate > 0` from persisted `deadlineYearIndex/deadlineDay` (`:530-537`) | same late path; overdue offers in the visible window are penalised without a caller hint | source-verified |
| Clean job but phase/season cap exhausted (`revenueCents === 0`) | `customJobStanding(..., completedCleanly && revenueCents > 0, ...)` | **no** positive standing (deliberate: no pay, no credit) | source-verified |
| `record_ancillary_income` late/failed custom | `standingHit` → `applyCustomWorkStandingHit` (`registry/finance.ts:~3255-3265`) | contractor `−hit`, named neighbour `−hit`; gate requires a known neighbour | source-verified |
| `record_ancillary_income` on time | `recordSaleReputation`? see note below | no explicit positive standing path in the reviewed block | source-verified |
| Contractor booking settled at Night | `settleDueContractorBookings` (`coop-system.ts:1577-1605`) | contractor `+2` (`CONTRACTOR_BOOKING_SETTLE_STANDING`) | source-verified |
| Contractor booking cancelled/forfeited | `settleBookingForfeiture` (`coop-system.ts:808-880`) | 25 % cash (or unpaid payable) + contractor `−3` | source-verified |
| `post_custom_offer` / `accept_custom_job` posted lane | `acceptCustomJob` posted branch | clean ⇒ neighbour standing path; late/failed ⇒ same hit path | source-verified |

## Observations

- `get_reputation` returns the reputation graph; for `neighbour:<id>` it overrides the stored score with `neighbour.standing` (`registry/community.ts:447-466`), so the two reads agree.
- `buildObservation` publishes `externalities.neighbours[].standing`, `contractor.contractorScore` and `contractor.contractorBand` (`engine/observe.ts:~4600-4720`).
- No alerts exist for late/failed custom work beyond the returned result data; the `applyCustomWorkStandingHit` reason lands in `lastReason` but there is no `custom_job` notice surfaced in the observation.

## Standing → economics feedback (the important negative result)

1. **Neighbour standing does not price or gate custom-job offers.** `publishedCustomJobOffers` (`custom-job-market.ts:375-445`) derives `rateCents`, `units`, service, deadline and inclusion solely from the neighbour's index and the week. Standing never enters. A neighbour at standing 0 or 100 receives the identical offer.
2. **Requirement of "standing > neutral priced into NAV"** lives in the community/NAV path, not in the custom-work loop; nothing in the review of `acceptCustomJob` reads it.
3. **Contractor standing changes capacity allocation only**, not the rate (`bookContractor`, `contractor-capacity.ts:420-432`). For a persona whose work is booked via `bookContractor`, that is a real effect (higher standing unlocks more crew-days), but the cash terms never move.
4. **`applyCustomWorkStandingHit` hits `COUNTERPARTY.contractor`, not the neighbour's reputation record**; only `neighbour.standing` moves for the neighbour (which `get_reputation` reads). `lastReason`/`defaults` on `neighbour:<id>` therefore differ between the timely path (which writes that key) and the late path.

## Evidence matrix

| Gate | Result | Basis |
|---|---|---|
| Exposed | pass | `get_reputation`/`get_community` read the stores; daily observation publishes neighbour standing and contractor score |
| Reachable | pass | no gate |
| Executed | pass | every listed path mutates `state.reputation` / `neighbour.standing` on the same state object that is returned |
| Effective | partial | standing moves durably, but neighbour standing never affects offer rate, demand or deadline; contractor standing affects capacity only |
| Observable and recoverable | partial | `get_reputation`/`get_community` before/after show the change; no alert for a standing hit; no observation disclosure of the "late" status of an offer |
| Settled and durable | pass | persisted on `state.reputation` / `state.neighbours`; survives tick/phase/year boundaries |
| Repeatable and economical | not established | no runtime probe |

## Stage findings

- **F26-21 (Medium)** — Neighbour standing has no economic connection to the custom-hire loop: offer rate, units, availability and deadline are derived only from the neighbour index and week (`publishedCustomJobOffers`). Serving neighbours well or badly changes nothing about future work, so the "protect standing/reputation" half of the persona has no service-booking consequence.
- **F26-22 (Low)** — `applyCustomWorkStandingHit` applies the neighbour penalty through `adjustNeighbourStanding` only; the `neighbour:<id>` reputation record (reason/defaults) is not updated, while the timely path (`postCustomWorkStanding`) writes both. `get_reputation` masks the difference by overwriting `score` with `neighbour.standing`, but `lastReason`/`defaults` differ.
- **F26-23 (Low)** — No alert or observation card is emitted for a standing hit or for a lapsed offer deadline; the only disclosure is the synchronous result data.

