# 5. Ancillary/custom work

## Header

- **Seed:** `1`, fixed-seed public-dispatcher probe executed (`probes/probe-18-ancillary.ts`).
- **Ruleset:** `realism_v1`. **Opening:** canonical `standard`. **Horizon:** 365 days / 1,460 ticks.
- **Evidence classes:** `source-verified`; `source-derived arithmetic`; `runtime-probed` (seed `1`).

## Scope

`post_custom_offer` and `record_ancillary_income`; verify published rate/units, off-farm wage path, owner availability, phase/season caps, dominance guard, costs, late liability, and whether capped jobs post real cash without duplicate income.

## Evidence matrix

| Gate | Tool / action | Schema & registration | Availability predicate | Handler → engine mutation | Scheduler / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Exposed — offer | `post_custom_offer` (order 58.5, `finance`, `M/A/E`) | `offerId`, `rateCents`, `units` | phase M/A/E | appends `custom_offer:<id>:<rate>:<units>:<licence>` to `programsState.applications` | none | applications list | returns `offerId`, `rateCents`, `units`, `key` | none | `postCustomOffer` in `finance.ts` | source-verified; runtime-probed |
| Effective — offer rate | rate/units authority | — | caller must post positive safe-integer rate/units; settlement uses the stored offer, ignoring caller `rateCents`/`units` (echoed in `ignoredArgs`) | `record_ancillary_income` parses `custom_offer:` entries | none | application key | `NO_OFFER` if unmatched (`ignoredArgs` when supplied) | none | `finance.ts` (`listedOffers` parsing) | source-verified; runtime-probed (`NO_WORK_EVIDENCE` block) |
| Exposed — record | `record_ancillary_income` (order 59, `finance`, `M/A/E`) | fallback schema | phase M/A/E | handler → ancillary cap + ledger postings | none | writes `extendedSystems.ancillary`, `programsState.funds` completion marker, ledger | full `data` block (`grossCents`, `recordedCents`, `costCents`, `netCents`, `cappedCents`, caps, `dominanceTripped`) | `custom_work` credit / `cash` debit; costs debited (`fuel`, `labor`, `repairs`, `contractor_expense`); late liability via `postCustomWorkLateLiability` | `finance.ts#record_ancillary_income`; `ancillary-income.ts` | source-verified; runtime-probed |
| Reachable — evidence | completed harvest work order | `offerId` for custom work | custom work requires a completed machine-bound harvest work order (`completedHarvestWorkEvidence`), else `NO_WORK_EVIDENCE`; wage-only path needs no order | `finance.ts` | none | — | `NO_WORK_EVIDENCE`, `enablingTool: harvest_field` | none | `completedHarvestWorkEvidence`; `NO_WORK_EVIDENCE` | source-verified; runtime-probed |
| Reachable — owner hours | owner availability | `offFarmHours`, `wageCentsPerHour`, optional `ownerHours` | `ownerHourConflict(ownerHours, 12)` (`OWNER_ANCILLARY_HOURS_AVAILABLE = 12`) per call; 13 h → `CAPACITY_EXCEEDED` | `finance.ts` | none | **does not read or write** `wellbeing.workedHoursToday` or the owner-day budget | `CAPACITY_EXCEEDED` (`ownerHoursAvailable: 12`) | none | `ownerHourConflict`; `OWNER_ANCILLARY_HOURS_AVAILABLE` | source-verified; runtime-probed (F18-05) |
| Effective — caps | phase + season caps | — | phase cap 6,000 / 9,000 / 4,500 c; season 4,000,000 c; cumulative `recordedThisPhaseCents`; `recordedCents = min(capped, remainingPhaseCap, remainingSeasonCap)` | `finance.ts` → `phaseAncillaryCapCents`, `seasonAncillaryRemainingCents`, `cappedAncillaryIncomeCents` | none | `assertAncillaryAndLabourSeams` | `cappedCents`, `remainingPhaseCapCents`, `remainingSeasonCapCents` | posts at the capped amount; zero-revenue path returns `OK` early (no zero ledger entry) | `ancillary-income.ts`; `finance.ts` | source-verified; runtime-probed |
| Effective — dominance | dominance guard | — | `ancillaryDominanceGuard(gross, phase, seasonIncome)`; when tripped it can block when caps are exhausted and emits a high-severity notice | `finance.ts` | none | notice `NOTICE-ANCILLARY-DOMINANCE-<year>-<day>` | `dominanceTripped`, `dominanceBlocked`, notice text | none | `ancillaryDominanceGuard` | source-verified |
| Effective — costs/late | costs + late liability | `fuelCents`, `laborCents`, `wearCents`, `travelCents`, `daysLate`, `completed`, `clientId` | costs net against recorded revenue; late claim priced by `customWorkLateLiabilityCents` even when capped; late/failed work needs a real neighbour (`UNKNOWN_NEIGHBOUR`) | `finance.ts` | none | completion marker `custom_work_completion:<order>:<machine>`; late key `custom_work_late:<order>:<machine>` | `liabilityCents`, `marginCents`, `standingHit` | cash-first liability + `accounts_payable` remainder (`postCustomWorkLateLiability`) | `customWorkLateLiabilityCents`; `postCustomWorkLateLiability` | source-verified |
| Effective — duplicate income | settlement once | — | completion marker prevents same-order re-settlement on a later day (`ALREADY_SETTLED`); same-day repeats still bounded by caps | `finance.ts` | none | `programsState.funds` marker; ledger once key | `ALREADY_SETTLED` | no duplicate | `isCustomWorkSettled`; `customWorkCompletionKey` | source-verified |

## Complete trace

1. `post_custom_offer` splits/validates `offerId`, `rateCents > 0`, `units > 0` and appends `custom_offer:<id>:<rate>:<units>:<licence>` to `programsState.applications`.
2. `record_ancillary_income`:
   - Determines `wageOnly = offerId === null && offFarmHours > 0 && wageCentsPerHour > 0`.
   - Custom work (`!wageOnly`) requires a matching listed offer (`NO_OFFER` otherwise), ignores caller `rateCents`/`units`, requires the licence flag if posted, and requires `completedHarvestWorkEvidence` (`NO_WORK_EVIDENCE`).
   - Checks owner hours against the fixed 12 h per call (`CAPACITY_EXCEEDED`), never against `ownerHoursForState` or `wellbeing.workedHoursToday` (F18-05).
   - Late/failed work requires a known neighbour (`UNKNOWN_NEIGHBOUR`), and `customWorkLateLiabilityCents` sets the liability independently of the income cap.
   - Caps gross at `min(phaseCap, remainingPhaseCap, remainingSeasonCap)` (morning 6,000 / afternoon 9,000 / evening 4,500; season 4,000,000) and computes `costCents = fuel + labor + wear + travel`, `netCents = recordedCents - costCents`.
   - If no money moves (`recordedCents === 0 && costCents === 0 && liabilityCents === 0`) it returns `OK` with `recordedCents: 0` and no zero-amount ledger entry.
   - Otherwise posts one balanced ledger entry (revenue credit `custom_work`, cash net, cost debits) under the completion/late once key; a late claim is settled by `postCustomWorkLateLiability` (cash-first, remainder `accounts_payable`).
   - Writes `extendedSystems.ancillary` and the `programsState.funds` completion marker.
3. `get_enterprise_status` exposes the ancillary income seam.

## Probe evidence (seed `1`, `probes/probe-18-ancillary.ts`)

- `OFFER_AND_NO_WORK_EVIDENCE`: `post_custom_offer offer1 5000×2` → `OK`, key `custom_offer:offer1:5000:2:0`; `record_ancillary_income` with `offerId: offer1` (caller rate 999,999, units 50) → `NO_WORK_EVIDENCE`, `enablingTool: harvest_field`.
- `WAGE_PATH_CAPS`: day 200 morning: 4 h × 1,500 c → `OK` `recordedCents 6000` (morning cap); second 4 h call → `OK` `recordedCents 0` (safe zero-revenue path, cash delta 6,000 c total, `workedHoursToday 0`).
- `OWNER_HOUR_BUDGET`: day 230 morning 19-head `harvest_dinner` → `ownerHours 7.9167`, `workedHoursToday 7.9167`; in the afternoon, 4 h off-farm at 1,000 c → `OK`, `recordedCents 4000`, and `workedHoursToday` stayed 7.9167 (11.92 h claimed in a day; F18-05).
- `OWNER_HOUR_PER_CALL`: 12 h → `OK`; 13 h → `CAPACITY_EXCEEDED` (`ownerHoursAvailable: 12`).

## Stage result

- **Exposed:** yes — both tools one registration, `finance`, `M/A/E`.
- **Reachable:** yes — wage-only path works with no offer/WO; custom work needs an offer plus a completed harvest work order.
- **Executed:** yes — seed-1 probes reached `OK`, `NO_WORK_EVIDENCE`, `CAPACITY_EXCEEDED`.
- **Effective:** **partial** — caps/costs/late liability/dominance behave; the 12 h owner-hour check is per call and does not touch the shared owner-day budget or `wellbeing.workedHoursToday` (F18-05).
- **Observable/recoverable:** yes — full cap/dominance data and enabling tools on refusals.
- **Settled/durable:** yes — balanced once-keyed postings; zero-revenue path returns `OK` (unlike agritourism F18-09).
- **Repeatable/economical:** capped by the 4,000,000 c season ceiling; wage rate is caller-supplied but bounded by the phase/season caps.
- **Outcome:** structurally complete, **partial** due to F18-05.

