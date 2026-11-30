# Stage 10: Standing and reputation consequences

Verify +2/−3 updates, the next-booking capacity effect and observation of standing.

**Audit persona (fixed for every stage).** Seed `audit-rerun3-b014` (source-only: no public-dispatcher or model run was authorised); ruleset `standard` (`CANONICAL` ruleset id); opening scenario `CANONICAL_OPENING_ID` (standard opening, yearIndex 0); horizon 365 days with week 30 in March. Source-derived arithmetic is **source-verified**; prior dated reports are **committed-artifact**; no claim in this folder is **runtime-probed** because no fixed-seed dispatcher probe was authorised. `bun test`, the full check chain and live model providers were not run. A helper, constant, notice or state field with no live caller is not an implemented loop.

## Complete trace

`hire-contractor.ts:1170-1183` applies +2 on immediate honour; `coop-system.ts:1171-1198` applies +2 on Night settlement; `coop-system.ts:501-559` applies −3 on cancellation/lapse. `contractorAdjustedRemainingPct:424-437` reads the persisted score on the next quote; `observe-views.ts:2920-2921,3182-3183` surfaces score and band.

## Evidence matrix

| Gate | Source symbol | What current source shows | Evidence class |
| --- | --- | --- | --- |
| Exposed | +2/−3 published | +2/−3 published | source-verified |
| Reachable | `contractorContext:139-149` | Score from persisted state | source-verified |
| Executed | `adjustReputation` at `:1170`/`:1194` | Reputation writes applied | source-verified |
| Effective | `contractorAdjustedRemainingPct:424-437` | Next quote reads new score | source-verified |
| Observable and recoverable | `observe-views.ts:3182-3183` | Score/band in observation | source-verified |
| Settled and durable | score in state survives tick | Score survives tick | source-verified |
| Repeatable and economical | second season keeps score | Second season keeps score | source-verified |

## Stage verdict

**Fully functional.** Verdict reflects the stage-specific evidence above; see `findings-and-fixes.md` for ranked gaps.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. Low quote-surface/rounding drift remains; no High or Critical finding is open. Post-remediation context: Booked-spray application gate — `coop-system.ts#boundSprayApplication` requires a completed `spray_field` order with matching field and bookingId. Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/application-constraints.ts#sprayDriftDecision`, `src/farmbench/engine/application-constraints.ts#carryoverPlantBackDays`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
