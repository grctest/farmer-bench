# Stage 5 - Ancillary / custom work

**Audit header:** seed `1` (designated) - ruleset `realism_v1` - opening `standard` -
horizon 365 days / 1,460 ticks - source-only, runtime **not re-probed**.

## Scope

Publish a custom-work offer, settle it only against published rate and units, record off-farm
wages within the owner-hour and phase/season caps, observe the dominance guard, pay costs, and
carry late liability. Two parallel public paths exist and were both traced.

## Tool surface

| Tool | Domain / phase | Registration | Availability | Handler -> engine |
| --- | --- | --- | --- | --- |
| `post_custom_offer` | finance / `M/A/E` | `finance.ts#financeToolEntries` order 58.5 | none | inline; appends `custom_offer:<id>:<rate>:<units>:<licence>` and optionally `custom_work_licence` |
| `record_ancillary_income` | finance / `M/A/E` | order 59 | none | inline; uses `ancillaryIncomeCents`, `cappedAncillaryIncomeCents`, `phaseAncillaryCapCents`, `ancillaryDominanceGuard`, `customWorkMarginCents`, `customWorkLateLiabilityCents`, `completedHarvestWorkEvidence`, `ownerHourConflict` |
| `quote_custom_job` | markets / `M/A/E` | `market-channels.ts#marketChannelsToolEntries` order 78.5 | none | `custom-job-market.ts#quoteCustomJob` |
| `accept_custom_job` | markets / `M/A/E` | order 78.6 | none | `custom-job-market.ts#acceptCustomJob` |

## Trace

### `post_custom_offer`

- **Exact schema:** generated. Handler reads `offerId`, `rateCents`, `units`, `licenceGranted`,
  `licenceRequired`; the description names offer, rate, units and licence, so those survive schema narrowing.
- **Registration / availability:** one entry, `finance`, `M/A/E`, no predicate.
- **Engine mutation:** validates a positive safe-integer rate and units, refuses an identical
  offer key (`ALREADY_SETTLED`), appends the application string and optionally the licence.
- **Caller authority:** the offer's rate and units are entirely caller-authored. This is the
  source consumed by both `record_ancillary_income` and `accept_custom_job`.
- **Scheduler / Night caller:** none.
- **Persisted state / invariants:** `programsState.applications` (validated structurally by
  `assertProgramsState`).
- **Observation / alert:** `customHire` sales slice lists offers and the remaining season cap
  from the ancillary seam only.
- **Ledger / NAV settlement:** none at posting.
- **Evidence class:** source-verified.

### `record_ancillary_income`

- **Exact schema:** generated. Handler reads `offFarmHours`, `wageCentsPerHour`, `offerId`,
  `ownerHours`, `daysLate`, `completed`, `clientId`, cost hints and work-order/machine evidence.
  `daysLate`/`clientId` are dropped by provider narrowing because the description does not name them.
- **Registration / availability:** one entry, `finance`, `M/A/E`, no predicate.
- **Handler / engine path:** custom work resolves rate/units from a posted offer (caller
  `rateCents`/`units` echoed as `ignoredArgs`), requires a completed machine-bound harvest order
  (`NO_WORK_EVIDENCE`, names `harvest_field`), computes the gross, truncates by remaining phase
  and season cap, prices costs and late liability, posts one balanced ledger entry with the
  completion once key, writes the season/phase cap seam, and applies a standing hit for late or
  failed work.
- **Verified good:** the phase cap is cumulative within a phase
  (`recordedThisPhaseCents`); the season cap is enforced; the ledger entry balances and cash
  equals the posted balance; caller rate/units cannot beat a posted offer.
- **Owner-hour gap:** the conflict runs only when `ownerHours` is supplied or
  `offFarmHours > 0`. The default `ownerHours = units + offFarmHours` is otherwise unchecked,
  so an oversized posted offer settles (F18-11).
- **Wage authority:** wage-only work takes `wageCentsPerHour` from the caller with no state or
  catalog authority, bounded only by the caps (F18-08 note; ranked Low/Medium).
- **Same-day duplicate:** once the completion marker exists, a same-day repeat sets no
  `postingOnceKey`, so the same harvest evidence can pay again up to the phase cap (F18-10).
- **Late liability:** `daysLate`/`completed` are caller-supplied; there is no deadline on a
  posted offer to derive lateness from (F18-08). The engine's
  `finance.ts#postCustomWorkLateLiability` (cash first, remainder to `accounts_payable`) is not
  called; the handler posts the loss inline (F18-25).
- **Scheduler / Night caller:** `compliance-night.ts#statusNoticesNight` emits an
  `ANCILLARY_INCOME` notice when the seam exists; no income settles at Night.
- **Persisted state / invariants:** `extendedSystems.ancillary` (incomeCents <= 4,000,000,
  phase/day/cap and `recordedThisPhaseCents` <= phase cap - validated by
  `invariants-extra.ts#assertExtendedSubSeams`), `programsState.funds[custom_work_settled:*]`.
- **Observation / alert:** `customHire` slice; `ANCILLARY_DOMINANCE` notice when a call reaches
  the cap.
- **Ledger / NAV settlement:** cash/`custom_work` for income, cash/costs and cash/`losses` for
  the liability leg; net cash equals the reported `netCents`.
- **Evidence class:** source-verified.

### `quote_custom_job` / `accept_custom_job`

- **Exact schema:** generated. `quote_custom_job` reads an offer id; `accept_custom_job` reads
  `offerId`, optional `hours` (off-farm hours), `completed`, `daysLate`. The provider schema keeps
  `offer_id` and `hours` but drops `completed`/`daysLate` (description does not name them).
- **Registration / availability:** one entry each, `markets`, `M/A/E`, no predicate.
- **Published offers:** `publishedCustomJobOffers` derives offers from known `farm`/`coop`
  neighbours (alternating harvest/tillage, rate `4000 + (index%4)*500`, units `2 + index%3`,
  deadline 7-11 days out) and from `custom_offer:` entries written by `post_custom_offer`
  (caller rate/units, service `custom_work`, deadline 7 days).
- **Handler / engine path:** `acceptCustomJob` refuses unknown offers, already accepted
  (`ALREADY_ACCEPTED` - **unregistered**, F18-06), licence, unknown neighbour for late/failed
  work, and owner-hour conflicts (computed unconditionally here). It computes gross, applies the
  phase cap **per call** (no per-phase accumulator), then the season cap from its own settled
  list (F18-07/F18-09), posts the ledger entry, records the settled job, and on a clean
  completion books contractor capacity and a field-effect work order when a field matches.
- **Double cash charge:** entries are `cash debit netCents; custom_work credit netCents;
  losses debit liabilityCents; cash credit liabilityCents`. Cash moves by
  `netCents - liabilityCents` while the result reports `netCents` (F18-05). Worked example:
  8,000c gross capped to 6,000c, 2,800c liability, reported net 3,200c, realized cash +400c.
- **Phase cap:** the season sum is the only cumulative bound; a fresh offer id in the same phase
  receives the full phase cap again (F18-07).
- **Late liability:** `deadlineDay`/`deadlineYearIndex` are published but never compared with the clock; `daysLate`/`completed` are caller options (F18-08).
- **Field effect:** `customJobFieldEffect` looks for a field whose `id` or `parcelId` equals
  `offer.clientId`; every clientId is `neighbour:`-prefixed, so it always returns null
  (F18-24).
- **Scheduler / Night caller:** none.
- **Persisted state / invariants:** `extendedSystems.customJobMarket.acceptedOfferIds` and
  `settled[]`. There is **no invariant** for this seam (not referenced by
  `assertDiversifiedState` or another validator); a malformed settled row would not be caught.
- **Observation / alert:** `quote_custom_job` lists offers; `customHire` slice reads only the
  other path's cap.
- **Ledger / NAV settlement:** cash/`custom_work`/`losses` as above; standing moves through
  `postCustomWorkStanding` and `applyCustomWorkStandingHit`.
- **Evidence class:** source-verified + committed-artifact (`tests/unit/w4-inputs.test.ts`
  asserts `ALREADY_ACCEPTED`, which is exactly the code the dispatcher rejects).

## Evidence matrix

| # | Claim | Evidence class | Source | Result |
| --- | --- | --- | --- | --- |
| 1 | Both offers and both settlers are registered once, `M/A/E`, visible | source-verified | orders 58.5/59/78.5/78.6 | pass |
| 2 | Custom work settles only against a posted offer | source-verified | `listedOffer` parse; caller rate/units echoed | pass |
| 3 | Custom work requires completed machine harvest evidence | source-verified | `completedHarvestWorkEvidence`; `NO_WORK_EVIDENCE` | pass |
| 4 | Phase cap is cumulative within a phase | source-verified | `recordedThisPhaseCents` (record path) | pass for `record_ancillary_income` |
| 5 | Phase cap is cumulative within a phase on the accept path | source-verified | no phase accumulator in `acceptCustomJob` | **fail** (F18-07) |
| 6 | One season cap covers all ancillary income | source-verified | two independent accumulators | **fail** (F18-09) |
| 7 | Realized cash equals reported net | source-verified | double liability credit in `acceptCustomJob` | **fail** (F18-05) |
| 8 | A repeated accept is a clean domain rejection | source-verified | `ALREADY_ACCEPTED` missing from `TOOL_RESULT_CODES` | **fail** (F18-06) |
| 9 | Same evidence cannot pay twice in a day | source-verified | once key dropped when the marker is today's | **fail** (F18-10) |
| 10 | Owner-hour budget is enforced on every call | source-verified | conditional check in `record_ancillary_income` | **fail** (F18-11) |
| 11 | Late liability is state-derived | source-verified | caller `daysLate`/`completed`; deadline never read | **fail** (F18-08) |
| 12 | Wage-only income has a state-derived wage | source-verified | caller `wageCentsPerHour` | partial (capped) |
| 13 | The dominance guard blocks rather than annotates | source-verified | cap math blocks; guard itself only raises a notice | pass via caps |
| 14 | Rejection is non-destructive | source-verified | every refusal returns the input `state` | pass |
| 15 | The custom-job seam is validated by an invariant | source-verified | no validator for `customJobMarket` | **fail** (invariant gap, F18-22 note) |

## Stage verdict

**Partially functional.** The record-ancillary path is a genuine engine-settled loop with
offer matching, work evidence, a cumulative phase cap and a season ceiling. The custom-job path
is parallel and weaker: a double cash charge on late work, a harness-error retry code, a
non-cumulative phase cap over caller-authored offers, and caller-declared lateness. The two
paths share no cap authority.

## Notes / non-findings

- `ancillaryDominanceGuard` is an annotation helper: the actual limit is the cap arithmetic
  (`remainingCap`, `remainingSeasonCap`). That is consistent with the published "buffer, not a
  strategy" intent.
- Wage-only income intentionally has no neighbour or offer prerequisite; its caps are the only
  bound. It is a documented trade-off, not a hidden gate.
- The `custom_work` debit for costs is an accounting classification, not a cash error.
