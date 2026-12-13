# Findings and fixes - custom-hire farmer (prompt 57)

Severity: high = value flow unreachable/wrong; medium = reachable but duplicated or mis-accounted; low = polish/consistency. Source-only run; runtime not re-probed.

Counts: **0 high, 4 medium, 2 low, 1 informational.**

## Medium

### F1 - Phase and season caps are tracked in two independent ledgers

- Evidence: `record_ancillary_income` uses `extendedSystems.ancillary` (`tools/registry/finance.ts:2898-2935`); `accept_custom_job` uses `customJobs.settled` (`engine/custom-job-market.ts:480-500`). Both call `cappedAncillaryIncomeCents` (`engine/ancillary-income.ts:71`), but neither sees the other's usage.
- Impact: the documented "per-phase cap for all ancillary income combined" (`ancillary-income.ts:15-19`) can be exceeded per phase by up to 2x and the season ceiling similarly.
- Fix: one shared ancillary-usage slice in state written by both tools (phase, day, recorded cents, season cents), or make one tool the only settlement authority.

### F2 - Late liability and standing are caller-attested

- Evidence: `daysLate`/`completed` come from tool arguments (`finance.ts:2800-2805`, `tools/registry/market-channels.ts:1418-1424`); the published offer deadline (`custom-job-market.ts:230-235`) is never compared to `state.clock`.
- Impact: an agent can claim on-time completion for a late job and avoid `customWorkLateLiabilityCents` (`ancillary-income.ts:152`) and `customWorkStandingHit` (`:169`).
- Fix: derive lateness from the offer deadline and work-order completion stamp; refuse a caller value that disagrees.

### F3 - The same posted offer can settle through both tools

- Evidence: `publishedCustomJobOffers` includes `custom_offer:` entries (`custom-job-market.ts:240-280`); `accept_custom_job` dedupes only on `customJobs.acceptedOfferIds` (`:340-350`), while `record_ancillary_income` dedupes on `custom_offer:` applications and `custom_work_completion:` markers (`finance.ts:2700-2760`). No shared key.
- Impact: double payment for one offer (and the caps do not bound the sum, see F1).
- Fix: share one settlement marker per offer id across both tools (e.g. write the `customJobs.acceptedOfferIds` marker from the finance path or vice versa).

### F4 - Neighbour standing penalty applied twice on late/failed `accept_custom_job`

- Evidence: `customJobStanding` (`custom-job-market.ts:110-134`) calls `postCustomWorkStanding` with `delta = -hit` (`community.ts:607-623`) and then, when not completed cleanly, `applyCustomWorkStandingHit` (`engine/finance.ts:200-218`), which subtracts the hit from neighbour standing again.
- Impact: the neighbour is charged `-2*hit` (and contractor `-hit`), twice the intended penalty.
- Fix: apply the hit once - either post the reputation/standing delta or call the hit helper, not both.

## Low

### F5 - `record_ancillary_income` standing hit targets the raw client id

- Evidence: `finance.ts:3080-3085` calls `adjustReputation(working, clientId, -standingHit, ...)` with `clientId` possibly `neighbour:<id>`; the canonical authorities use `COUNTERPARTY.contractor` and the bare neighbour id (`community.ts:607`, `finance.ts:207-217`).
- Impact: `customWorkBuyerStanding` (`finance.ts:267`) does not move for a late job settled through this tool, and neighbour standing is not touched.
- Fix: canonicalize the id and route through `applyCustomWorkStandingHit`.

### F6 - The Night phase cap is unreachable

- Evidence: `PHASE_CAP_CENTS.night = 3000` (`ancillary-income.ts:25`), but `record_ancillary_income` is `phase: 'M/A/E'` (`finance.ts:2633-2640`) and both settlement paths map `night` to `evening` (`finance.ts:2900`, `custom-job-market.ts:395`).
- Impact: dead constant; evening's 4,500 applies where night's 3,000 was intended.
- Fix: either remove the night cap or stop remapping the phase and make the tool callable at Night.

## Informational

- **F7 - Caller-supplied cost components.** `fuelCents`/`laborCents`/`wearCents`/`travelCents` (`finance.ts:2860-2870`) are unverified. They only reduce the agent's own cash, so this is not a mint, but the margin basis is self-reported. Deriving them from the bound work order/machine would make the margin honest.
