# Stage 9: Settlement and ledger/NAV

Verify one balanced posting, no second charge at completion, and NAV liability/asset treatment.

**Audit persona (fixed for every stage).** Seed `audit-rerun3-b014` (source-only: no public-dispatcher or model run was authorised); ruleset `standard` (`CANONICAL` ruleset id); opening scenario `CANONICAL_OPENING_ID` (standard opening, yearIndex 0); horizon 365 days with week 30 in March. Source-derived arithmetic is **source-verified**; prior dated reports are **committed-artifact**; no claim in this folder is **runtime-probed** because no fixed-seed dispatcher probe was authorised. `bun test`, the full check chain and live model providers were not run. A helper, constant, notice or state field with no live caller is not an implemented loop.

## Complete trace

Immediate settlement posts `postLedgerEntry` once (`hire-contractor.ts:1114-1126`) with `contractor_expense` (or `structures` for installed tile) debited and `cash` credited at `ratePerAcre × acres`, then adjusts cash from the ledger (`:1170-1183`). Future settlement posts once in `coop-system.ts:1158-1198` and removes the scheduled item; `scoreFarmRun:1192-1205` counts outstanding `contractor_booking` amount as a payable so NAV is not overstated before Night.

## Evidence matrix

| Gate | Source symbol | What current source shows | Evidence class |
| --- | --- | --- | --- |
| Exposed | ledger accounts at `:1118-1125` | Ledger accounts published | source-verified |
| Reachable | cash check `:689-698` | Cash checked before charge | source-verified |
| Executed | `postLedgerEntry` once at `:1114-1126`/`:1158-1170` | One balanced posting | source-verified |
| Effective | `scoring.ts:1192-1205` | NAV counts payable/asset | source-verified |
| Observable and recoverable | `CONTRACTOR_BOOKING_SETTLED` notice | Notice names settlement | source-verified |
| Settled and durable | item removed from `scheduled` | Survives next tick | source-verified |
| Repeatable and economical | next tick keeps ledger | Year boundary keeps record | source-verified |

## Stage verdict

**Fully functional.** Verdict reflects the stage-specific evidence above; see `findings-and-fixes.md` for ranked gaps.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. Low quote-surface/rounding drift remains; no High or Critical finding is open. Post-remediation context: Booked-spray application gate — `coop-system.ts#boundSprayApplication` requires a completed `spray_field` order with matching field and bookingId. Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/application-constraints.ts#sprayDriftDecision`, `src/farmbench/engine/application-constraints.ts#carryoverPlantBackDays`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
