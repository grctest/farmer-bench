# Stage 4: Booking, lead time and capacity

Verify the 9-week scan, field/phase/acres validation, quote floor and 0% `CONTRACTOR_UNAVAILABLE` rejection.

**Audit persona (fixed for every stage).** Seed `audit-rerun3-b014` (source-only: no public-dispatcher or model run was authorised); ruleset `standard` (`CANONICAL` ruleset id); opening scenario `CANONICAL_OPENING_ID` (standard opening, yearIndex 0); horizon 365 days with week 30 in March. Source-derived arithmetic is **source-verified**; prior dated reports are **committed-artifact**; no claim in this folder is **runtime-probed** because no fixed-seed dispatcher probe was authorised. `bun test`, the full check chain and live model providers were not run. A helper, constant, notice or state field with no live caller is not an implemented loop.

## Complete trace

`hire-contractor.ts:300-323` requires a positive integer `acres ≤ field.acres` and prices whole-field acres; `:238-241` rejects unknown fields; `:330-370` requires a future integer `startDay` in 1..365; `:389-420` rejects overlapping windows; `:447-489` rejects a start beyond `currentWeek+8`; `:490-543` enforces the integer quote floor on future bookings; `:497-521` returns `CONTRACTOR_UNAVAILABLE` with `nextAvailableWeek` and a refusal notice; `:583-649` persists week/acres/service/crew-days/locked cost. `bookContractor:352-415` caps reputation at physically free crew-days so offers cannot create capacity.

## Evidence matrix

| Gate | Source symbol | What current source shows | Evidence class |
| --- | --- | --- | --- |
| Exposed | `stringArgAny` aliases `hire-contractor.ts:163-166,490` | Schema admits aliases | source-verified |
| Reachable | `hire-contractor.ts:238-299,330-370` | Real field + M/A/E + future day | source-verified |
| Executed | `bookContractor:352-415` | bookContractor routes to pool | source-verified |
| Effective | `:369-380` physical free cap | No offer-created capacity | source-verified |
| Observable and recoverable | `CONTRACTOR_UNAVAILABLE` + `nextAvailableWeek` | Specific unavailable code + next week | source-verified |
| Settled and durable | `bookingItem:583-615` | Booking persisted with locked cost | source-verified |
| Repeatable and economical | `WINDOW_OVERLAP`/horizon guards | Overlap/horizon guards fail safely | source-verified |

## Stage verdict

**Partially functional.** Verdict reflects the stage-specific evidence above; see `findings-and-fixes.md` for ranked gaps.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. Low quote-surface/rounding drift remains; no High or Critical finding is open. Post-remediation context: Booked-spray application gate — `coop-system.ts#boundSprayApplication` requires a completed `spray_field` order with matching field and bookingId. Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/application-constraints.ts#sprayDriftDecision`, `src/farmbench/engine/application-constraints.ts#carryoverPlantBackDays`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
