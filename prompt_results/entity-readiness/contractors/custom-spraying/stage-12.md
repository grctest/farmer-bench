# Stage 12: Profit, invariants and repeatability

Reconcile a fixed-seed season and confirm guard paths, invariants and the 9-week/365-day boundaries.

**Audit persona (fixed for every stage).** Seed `audit-rerun3-b014` (source-only: no public-dispatcher or model run was authorised); ruleset `standard` (`CANONICAL` ruleset id); opening scenario `CANONICAL_OPENING_ID` (standard opening, yearIndex 0); horizon 365 days with week 30 in March. Source-derived arithmetic is **source-verified**; prior dated reports are **committed-artifact**; no claim in this folder is **runtime-probed** because no fixed-seed dispatcher probe was authorised. `bun test`, the full check chain and live model providers were not run. A helper, constant, notice or state field with no live caller is not an implemented loop.

## Complete trace

`assertStateInvariants` (`invariants-extra.ts#assertScheduledItems:726-748`) requires positive integer amount/crew-days, a published service id and a real `fieldId`; `facade.ts:185` and Night-close validation run it. `bookContractor` and `elevatorSlots` are reseeded per `seed/yearIndex/weekIndex`. Horizon is `currentWeek+8` for booking and 365 days for the season. No fixed-seed dispatcher run was executed, so a 365-day terminal-state claim is not made here.

## Evidence matrix

| Gate | Source symbol | What current source shows | Evidence class |
| --- | --- | --- | --- |
| Exposed | `invariants-extra.ts#assertScheduledItems:726-748` | Invariants published | source-verified |
| Reachable | `facade.ts:185` Night validation | Invariant scan on Night close | source-verified |
| Executed | `settleDueContractorBookings:886-1200` | Booking lifecycle completes | source-verified |
| Effective | no phantom inventory/cash | No phantom inventory/cash | source-verified |
| Observable and recoverable | `CONTRACTOR_BOOKING_*` notices | Codes disclose failure | source-verified |
| Settled and durable | snapshot survives tick | Snapshot survives tick | source-verified |
| Repeatable and economical | `currentWeek+8` and 365-day bounds | 9-week/365-day boundaries hold | source-verified |

## Stage verdict

**Partially functional.** Verdict reflects the stage-specific evidence above; see `findings-and-fixes.md` for ranked gaps.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. Low quote-surface/rounding drift remains; no High or Critical finding is open. Post-remediation context: Booked-spray application gate — `coop-system.ts#boundSprayApplication` requires a completed `spray_field` order with matching field and bookingId. Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/application-constraints.ts#sprayDriftDecision`, `src/farmbench/engine/application-constraints.ts#carryoverPlantBackDays`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
