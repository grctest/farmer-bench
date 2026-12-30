# 05 Revenue

## Context record

- Evidence re-derived: 2026-12-28 (source-only).
- Seed: not re-probed; code default `farmbench`; shipped persona seed `scenario-custom-hire-operator`.
- Ruleset: `realism_v1`.
- Opening scenario: `custom-hire-operator-year` (`runner/scenario-library.ts:93-101`).
- Horizon: 365 days × 4 phases.
- Evidence classes: **source-verified**.

## Revenue authorities

- `customWorkRevenueCents(rateCents, units)` — `engine/ancillary-income.ts:77` — `round(rate × units)`, non-negative only.
- `phaseAncillaryCapCents(phase)` — `:41` — morning 6,000; afternoon 9,000; evening 4,500; night 3,000 cents.
- `cappedAncillaryIncomeCents` — `:67` — phase cap wrapper.
- `seasonAncillaryRemainingCents` — `:31` — `SEASON_ANCILLARY_CAP_CENTS = 4_000_000` (`:29`).
- `customWorkLateLiabilityCents` — `:148` — `round(promised × (0.25 + 0.10 × min(daysLate, 10)))`, zero when on time; `customWorkStandingHit` — `:169` — 0 on time, `min(25, 5×daysLate)` late, 30 failed.
- `ancillaryDominanceGuard` — `:183`.

Both income outlets share one persisted ledger on `extendedSystems.ancillary` (`capYearIndex`, `capDay`, `capPhase`, `recordedThisPhaseCents`, `incomeCents`), so neither path can double the phase or season cap.

## `accept_custom_job` settlement trace

In `acceptCustomJob` (`engine/custom-job-market.ts:498`):

1. `grossCents = ancillaryIncomeCents(offFarmHours, 0, customWorkRevenueCents(offer.rateCents, offer.units), Number.MAX_SAFE_INTEGER)` (`:698`) — published rate × units plus off-farm hours; no caller rate/unit/client is ever read (`offer` comes from `publishedCustomJobOffers`).
2. `revenueCents = min(gross, remainingPhaseCap, remainingSeasonCap)` (`:705-709`).
3. `claim = customWorkLateLiabilityCents(...) + (completed ? 0 : 25% × rate × units)`; `liabilityCents = min(revenueCents, claim)`; `netCents = revenueCents − liabilityCents` (`:711-717`). A capped or loss-making job still settles: `liabilityCents` is clamped to the capped revenue rather than refusing.
4. Standing: `customJobStanding` (`:178`) — clean ⇒ `postCustomWorkStanding(+1)` then `recordCustomWorkSale(state, 0, workOrderId)`; late/failed ⇒ `applyCustomWorkStandingHit`.
5. Ledger (`:727-753`), one balanced entry under once key `custom_job:${offerId}`:
   - `cash` debit `netCents` (when > 0)
   - `custom_work` credit `revenueCents` (when > 0)
   - `losses` debit `liabilityCents` (when > 0)
   Debits = `net + liability = revenue` = credits. **Balanced.**
6. Crew leg (`:822-849`), separate once-keyed entry `custom_job_crew:${offerId}`: `contractor_expense` debit / `cash` credit `crewCostCents`.
7. Persistence: `extendedSystems.ancillary` updated with `incomeCents = seasonAfter`, `recordedThisPhaseCents = alreadyRecorded + revenueCents`; `extendedSystems.customJobMarket` appends `acceptedOfferIds` and a `SettledCustomJob` row with `revenueCents`, `grossCents`, `ownerHours`, `settledYearIndex`, `settledDay`; `extendedSystems.wellbeing.workedHoursToday += ownerHours` (`withOwnerHours`, `:106`).
8. Duplicate acceptance: second call returns `ALREADY_ACCEPTED` before any mutation; the ledger once key is a second guard.
9. Invariants: `assertCustomJobMarket` in `engine/state/invariants-extra.ts:3308-3350` checks unique `acceptedOfferIds`, unique settled offers, that each settled offer was accepted, and safe-integer `revenueCents`/`ownerHours`; `invokeToolCore` runs `assertStateInvariants` after every mutating call (`runner/dispatcher.ts:1655-1675`).

## `record_ancillary_income` settlement trace

`registry/finance.ts:2915-3420`:

- Offer-backed (non-wage) path reads the posted offer from `programsState.applications`, requires `completedHarvestWorkEvidence` (`:202`), dedupes via `customWorkCompletionKey(orderId:machineId)` (`engine/finance.ts:246`) and the ledger once key, applies the same phase/season caps, and computes `liabilityCents` from the **full** published rate×units (not the capped revenue — `:3218-3226` comment: the late claim is not truncated by the cap).
- Cost entries are caller-supplied `fuelCents`, `laborCents`, `wearCents`, `travelCents` (`:3196-3211`) posted as debits to `fuel`, `labor`, `repairs`, `contractor_expense`, with `netCents = recordedCents − costCents` on the cash leg. Balance holds in both signs: positive `net` debits cash + costs = recorded credits; negative `net` credits cash + debits costs = recorded credits.
- The path returns `OK` with the capped amount in `data` rather than rolling the posting back (`cappedCents`, `dominanceBlocked`), matching the documented behaviour in `lat.md/enterprise-economics.md`.
- It emits `ANCILLARY_DOMINANCE` notice when the guard trips (once per day); `acceptCustomJob` never consults `ancillaryDominanceGuard` and never emits that notice.

## Caller-trusted economics

1. **Wage-only path is caller-priced.** `wageOnly = offerId === null && offFarmHours > 0 && wageCentsPerHour > 0` (`:2945`), and `wageCentsPerHour` is read straight from the caller (`:2938`) with no published wage authority: `offFarmWageCents(offFarmHours, wageCentsPerHour)` (`ancillary-income.ts:64`). `record_ancillary_income {offFarmHours: 1, wageCentsPerHour: 9000}` pays 9,000 cents with no evidence, no offer and no prerequisite. The only guard is the phase cap (22,500/day across all phases) and the season cap (4,000,000) — the same scripted driver uses `wageCentsPerHour: 10_000` (`runner/scripted.ts:926`). An agent can therefore mint the entire $40,000 season ancillary ceiling with 445 one-product calls. Rate is **not** engine-derived.
2. **Cost lines are caller-declared.** `fuelCents`/`laborCents`/`wearCents`/`travelCents` are caller arguments; they only move cash the wrong way (a debit), so they cannot mint, but they can inflate `repairs`/`contractor_expense` and tax deductions with no engine basis.
3. **Posted-offer rate/units are caller-authored** (`post_custom_offer`, Medium F26-10) — bounded by caps.
4. **Neighbour path is not caller-priced**: `rateCents`/`units`/`clientId` come only from `publishedCustomJobOffers`; `acceptCustomJob`'s schema does not expose them.

## One-outlet parity check

Both outlets share the same cap ledger and both enforce the owner-hour/CLIENT gates, but they do **not** share the income-evidence gate: `record_ancillary_income` requires a completed, machine-bound harvest order; `accept_custom_job` accepts any completed work order for a posted `custom_work` offer (F26-09). The same `custom_work` account and the same season/phase caps therefore have two different proofs of work.

## Evidence matrix

| Gate | Result | Basis |
|---|---|---|
| Exposed | pass | `accept_custom_job`, `record_ancillary_income` registered once; caps published |
| Reachable | pass | no gate blocks either call in the opening state |
| Executed | pass | both handlers post ledger entries via `postLedgerEntry` and mutate persisted state |
| Effective | **fail** | caller-priced wage-only path can mint the full season ancillary ceiling; posted-offer evidence parity missing |
| Observable and recoverable | partial | result data returns gross/capped/liability/net/remaining caps; `accept_custom_job` does not emit the dominance notice |
| Settled and durable | pass (source-derivable) | balanced entries, once keys, persisted ancillary ledger and `customJobMarket` seam, invariants validated after each call |
| Repeatable and economical | not established | no runtime probe |

## Stage findings

- **F26-18 (Critical — money mint)** — `record_ancillary_income`'s wage-only path accepts an arbitrary caller `wageCentsPerHour` with no engine wage authority. Income is bounded only by the phase/season caps (4,000,000 cents per season), so an agent can manufacture the entire ancillary ceiling out of nothing at any time, independent of any work, offer or standing.
- **F26-19 (Low)** — `accept_custom_job` never consults `ancillaryDominanceGuard` and never emits `ANCILLARY_DOMINANCE`, unlike `record_ancillary_income`; the same cap state produces different observability across the two outlets.
- **F26-20 (Low)** — `accept_custom_job` reports `revenueCents` (pre-liability) as the settled revenue while `netCents` is the cash leg; the persisted `SettledCustomJob.revenueCents` stores the pre-liability figure, so a later ledger reconciliation against the row will differ by the liability.

