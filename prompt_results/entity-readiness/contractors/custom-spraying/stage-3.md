# Stage 3: Best and worst time to hire: seasonal capacity windows

Reconcile the Gaussian demand window with the seeded crew-day pool and the agent's visibility of booked share.

**Audit persona (fixed for every stage).** Seed `audit-rerun3-b014` (source-only: no public-dispatcher or model run was authorised); ruleset `standard` (`CANONICAL` ruleset id); opening scenario `CANONICAL_OPENING_ID` (standard opening, yearIndex 0); horizon 365 days with week 30 in March. Source-derived arithmetic is **source-verified**; prior dated reports are **committed-artifact**; no claim in this folder is **runtime-probed** because no fixed-seed dispatcher probe was authorised. `bun test`, the full check chain and live model providers were not run. A helper, constant, notice or state field with no live caller is not an implemented loop.

## Complete trace

`contractorPoolCrewDays:121-142` draws `40 × (0.85 + 0.3 × uniform)` (range 34–46); `contractorBookedShare:150-175` is a Gaussian `exp(-0.5×((week-16)/3)^2) × (0.55 + 0.45×noise)`. `contractorWeekQuote:309-342` publishes pool/booked/remaining/rate/index per week; `machinery.ts#contractorMarketView:446-489` publishes them for 9 weeks, `observe-views.ts:2996` for 8. `bookContractor:400-414` returns `nextAvailableWeek` verified by `nextWeekWithCapacityFor:238-260`.

## Evidence matrix

| Gate | Source symbol | What current source shows | Evidence class |
| --- | --- | --- | --- |
| Exposed | `contractorPoolCrewDays:121-142` (40) | 40 base crew-days published | source-verified |
| Reachable | `contractorBookedShare:150-175` (week 16) | 16-week Gaussian booked share published | source-verified |
| Executed | `contractorWeekQuote:309-342` | Pool draw and share drive quote | source-verified |
| Effective | `bookContractor:369-380` | Capacity can starve at peak | source-verified |
| Observable and recoverable | `machinery.ts:446-489`; `observe-views.ts:2996` | Booked share visible pre-commit | source-verified |
| Settled and durable | `contractorSpec.startDay/endDay` | Due-year-aware week id | source-verified |
| Repeatable and economical | `uniform(seed, yearIndex)` reseed | Seed/year reseeds pool | source-verified |

## Stage verdict

**Partially functional.** Verdict reflects the stage-specific evidence above; see `findings-and-fixes.md` for ranked gaps.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. Low quote-surface/rounding drift remains; no High or Critical finding is open. Post-remediation context: Booked-spray application gate — `coop-system.ts#boundSprayApplication` requires a completed `spray_field` order with matching field and bookingId. Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/application-constraints.ts#sprayDriftDecision`, `src/farmbench/engine/application-constraints.ts#carryoverPlantBackDays`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
