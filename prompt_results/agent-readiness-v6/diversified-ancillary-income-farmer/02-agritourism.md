# 2. Agritourism

## Header

- **Seed:** `1`, fixed-seed public-dispatcher probe executed (`probes/probe-18-agritourism.ts`).
- **Ruleset:** `realism_v1`. **Opening:** canonical `standard`. **Horizon:** 365 days / 1,460 ticks.
- **Evidence classes:** `source-verified`; `source-derived arithmetic`; `runtime-probed` (seed `1`).

## Scope

`offer_agritourism`: verify seasonal offering IDs, daily headcount, active non-crop policy above 20 heads, labour postings, standing-scaled gross, duplicate events, and rejection recovery.

## Evidence matrix

| Gate | Tool / action | Schema & registration | Availability predicate | Handler → engine mutation | Scheduler / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Exposed | `offer_agritourism` (order 130, `markets`, `M/A/E`) | generated fallback `["action","heads","offeringId","offering_id"]`; one registration; `acceptsDryRun` via markets | phase M/A/E only; no `available`/`prerequisite`; night blocked by dispatcher | handler in `diversificationToolEntries` validates offering (`isAgritourismOffering`) → `hostAgritourism(state, offeringId, heads, clock)` | none (synchronous action) | writes `extendedSystems.diversified.events` (current-year only), `extendedSystems.ancillary`, `extendedSystems.wellbeing.workedHoursToday`, `ledger`, `finance.cashCents`, neighbour standing | result data: `revenueCents`, `ownerHours`, `grossRevenueCents`, `ancillaryCapped`, `seasonRemainingCents`, `dominanceTripped`, `standingFactor` | balanced postings: `cash`/`other_income` (revenue) and `labor`/`cash` (labour) each behind `agritourism-revenue:<eventId>` / `agritourism-labour:<eventId>` once keys | `diversificationToolEntries`; `hostAgritourism`; `AGRITOURISM_OFFERINGS`; `isAgritourismOffering` | source-verified |
| Reachable — season | season window per offering | — | `clock.day` in `[seasonStartDay, seasonEndDay]` else `OUT_OF_SEASON` | `hostAgritourism` | none | — | rejection code `OUT_OF_SEASON` (no data) | none | `AGRITOURISM_OFFERINGS` (u_pick 150–280, farm_tours 90–300, school_visits 120–270, harvest_dinner 220–320) | source-verified |
| Reachable — headcount | per-event heads and daily head | `heads` number | `1 ≤ heads ≤ offering.maxHeadsPerDay`; daily cumulative ≤ `MAX_AGRITOURISM_HEADS_PER_DAY` (80) | `hostAgritourism` | none | `event.heads` validated by `assertDiversifiedState` | `CAPACITY_EXCEEDED` with `bookedHeads`, `maxHeadsPerDay` | none | `hostAgritourism`; `MAX_AGRITOURISM_HEADS_PER_DAY`; `assertDiversifiedState` | source-verified |
| Reachable — owner hours | owner budget | — | `bookedOwnerHours + ownerHours ≤ MAX_AGRITOURISM_OWNER_HOURS_PER_DAY` (8) and `ownerHoursUsed + ownerHours ≤ SUSTAINABLE_DAILY_HOURS` (10) | `hostAgritourism` reads `ownerHoursForState`; writes `wellbeing.workedHoursToday` | none | `wellbeing.workedHoursToday` (Night resets the daily counter) | `CAPACITY_EXCEEDED` with `ownerHoursUsed`, `ownerHoursBudget`, `remainingOwnerHours` | none | `hostAgritourism`; `ownerHoursForState`; `MAX_AGRITOURISM_OWNER_HOURS_PER_DAY` | source-verified |
| Reachable — insurance | non-crop cover >20 heads | `state.programsState.applications` (`noncrop_policy:` records) | **per call:** `nonCropCoverageForAgritourism(state, heads)` requires `heads ≤ 20` or a policy whose `sumInsuredCents ≥ heads × AGRITOURISM_LIABILITY_CENTS_PER_HEAD` (25,000) and `policyActive(...)` | `hostAgritourism` → `nonCropCoverageForAgritourism` | none | reads applications only | `INSURANCE_REQUIRED` with `enablingTool: 'enroll_non_crop_policy'` | none | `nonCropCoverageForAgritourism`; `policyActive`; `decodeNonCropPolicy` | source-verified |
| Reachable — cash | labour cost | — | `state.finance.cashCents ≥ labourCostCents` else `INSUFFICIENT_FUNDS` | `hostAgritourism` | none | — | `INSUFFICIENT_FUNDS` | none | `hostAgritourism` | source-verified |
| Effective — caps | phase + season caps | — | phase cap from `phaseAncillaryCapCents`: morning 6,000 / afternoon 9,000 / evening 4,500 c; `SEASON_ANCILLARY_CAP_CENTS = 4,000,000` | `hostAgritourism` computes `minimum(capped, remainingPhaseCap, seasonRemainingCents)` and records `extendedSystems.ancillary` | none | `assertAncillaryAndLabourSeams` requires `incomeCents ≤ 4,000,000` and `recordedThisPhaseCents ≤ phase cap` | `ancillaryCapped`, `seasonRemainingCents`, `dominanceTripped` (info only here) | revenue posted at the capped amount; labour at full cost | `auxiliary` → `ancillary-income.ts`; `assertAncillaryAndLabourSeams` | source-verified; runtime-probed |
| Effective — cap exhaustion | second event after cap | — | `revenueCents = min(capped, remainingPhaseCap, seasonRemainingCents)` can be 0 | `hostAgritourism` still calls `postOnceKeyedLedgerEntry` with amount 0 | none | ledger validator throws `ledger entry amount must be a positive safe integer`; dispatcher returns `HARNESS_ERROR` | `HARNESS_ERROR` (`harness: true`) instead of a capped success | no posting; event lost | `hostAgritourism`; `ledger.ts` | runtime-probed (F18-09) |
| Effective — standing | standing-scaled gross | — | `averageCommunityStanding` → `communityStandingMultiplier` | `hostAgritourism` multiplies `pricePerHeadCents × heads × standingFactor`; `adjustNeighbourStanding` on neighbour[0] | none | event stores `standingFactor`, `standingBasis` | event fields reported | n/a | `hostAgritourism`; `communityStandingMultiplier` | source-verified |
| Effective — duplicate events | same-day repeats | — | dispatcher idempotency only for same args+`callId` (different rounds get a new key); engine allows multiple events/day subject to the daily head + owner-hour + phase caps | `hostAgritourism` appends a new `AGRI-<year>-<n>` event | none | `MAX_AGRITOURISM_EVENTS = 400` per season; IDs unique in `assertDiversifiedState`; prior-year events aged out on write | `RECORD_CAP_EXCEEDED` with `enablingTool: get_enterprise_status` | each event has its own once keyed postings | `nextDiversifiedAssetId`; `assertDiversifiedState` | source-verified |
| Observable | status output | — | — | `get_enterprise_status` returns `offerings: AGRITOURISM_OFFERINGS` (season band, price/head, maxHeads, labour minutes, standing delta) and `diversified.events` | none | — | — | — | `get_enterprise_status` | source-verified |

## Complete trace

`invokeTool` → `validateToolArgs` (fallback schema admits `offeringId`/`offering_id`/`heads`) → handler:

1. `isAgritourismOffering(offeringId)` else `UNKNOWN_PROGRAM`.
2. `hostAgritourism(state, offeringId, numberArg(input,'heads',1), state.clock)`.
3. `hostAgritourism` checks, in order: offering exists; safe-integer heads within per-event max; season window; non-crop cover (`heads > 20`); cumulative daily heads/owner hours; shared owner budget (`ownerHoursForState`); per-season event count (`MAX_AGRITOURISM_EVENTS`); cash ≥ labour.
4. Revenue: `gross = round(pricePerHeadCents × heads × standingFactor)`; phase cap → `cappedAncillaryIncomeCents`; `remainingPhaseCap`; `seasonRemainingCents`; `revenue = min(...)`.
5. Labour: `round(labourMinutesPerHead × heads × DIRECT_LABOUR_CENTS_PER_HOUR / 60)` at 1,800 c/h.
6. Ledger: `postOnceKeyedLedgerEntry` revenue (`cash` debit / `other_income` credit) then labour (`labor` debit / `cash` credit), each once-keyed by event id; `finance.cashCents` re-derived from the ledger.
7. Standing: `adjustNeighbourStanding(state, neighbours[0].id, offering.standingDelta, clock)`.
8. Persist: `diversified.events` (current-year slice + new event), `ancillary` (`incomeCents`, `capYearIndex`, `capDay`, `capPhase`, `recordedThisPhaseCents`), `wellbeing.workedHoursToday`.

## Probe evidence (seed `1`, `probes/probe-18-agritourism.ts`)

- `DAY1_OUT_OF_SEASON`: `offer_agritourism farm_tours` on day 1 → `OUT_OF_SEASON`.
- `SPLIT_CALL_NO_POLICY`: day 95 `farm_tours` 15 heads morning → `OK`, 6,000 c; 10 heads afternoon → `OK`, 9,000 c; events `AGRI-0-1` + `AGRI-0-2`, 25 total heads, no policy (F18-02 confirmed).
- `SAME_PHASE_CAP_EXHAUSTED`: day 95 morning 15 heads → `OK` 6,000 c; second same-phase call → `HARNESS_ERROR: ledger entry amount must be a positive safe integer` (F18-09).
- `SINGLE_25_NO_POLICY`: day 95 `farm_tours` 25 heads → `INSURANCE_REQUIRED` (`enablingTool: enroll_non_crop_policy`), no cash/event change.
- `WITH_POLICY_25`: `enroll_non_crop_policy` on `combine_class7` (`sumInsuredCents 825000`, `requiredCents 660000`) → `OK`; 25-head call → `OK` (6,000 c morning cap).
- `HARVEST_DINNER_BAND`: with cover active, 24 heads → `CAPACITY_EXCEEDED` (`ownerHours: 10`, `maxOwnerHoursPerDay: 8`); 19 heads → `OK`, 6,000 c (F18-07 confirmed).
- `PHASE_CAP_AFTERNOON`: `u_pick` 4 heads → 7,200 c, then 7,200 c capped to 1,800 c, third call → `HARNESS_ERROR`; `ancillary.recordedThisPhaseCents` 9,000.
- `DUPLICATE_EVENT_IDS`: same-day repeat after the morning cap → `HARNESS_ERROR`.

## Stage result

- **Exposed:** yes — exactly one registration, `markets`, phase `M/A/E`, provider-visible, schema admits `offeringId`/`offering_id`/`heads`.
- **Reachable:** yes (from day 90); >20-head cover is reachable via `enroll_non_crop_policy` on an owned asset (e.g. a starting machine) but see the bypass below.
- **Executed:** yes in source (sync handler → engine); probes reached `OK` and the documented refusal codes.
- **Effective:** **partial** — the >20-head compliance gate is per-call and can be split (F18-02); phase/season cap exhaustion throws `HARNESS_ERROR` (F18-09); `harvest_dinner` band drift (F18-07).
- **Observable/recoverable:** yes — specific codes (`OUT_OF_SEASON`, `CAPACITY_EXCEEDED` with booked/owner details, `INSURANCE_REQUIRED` with `enroll_non_crop_policy`, `INSUFFICIENT_FUNDS`, `RECORD_CAP_EXCEEDED`), except the cap-exhaustion crash.
- **Settled/durable:** yes while `revenueCents > 0` — two balanced once-keyed postings; invariants bound collections/income.
- **Repeatable/economical:** repeats are allowed until the phase/season caps; max annual net is bounded by the 4,000,000 c shared season ceiling.
- **Outcome:** structurally complete but **partial**: F18-02 (High), F18-09 (Critical) and F18-07 (Low).

