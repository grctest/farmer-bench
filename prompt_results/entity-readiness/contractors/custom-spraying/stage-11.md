# Stage 11: Observation and the next enabling tool

Verify quotes, booked share, bookings and next actions are disclosed with specific enabling tools.

**Audit persona (fixed for every stage).** Seed `audit-rerun3-b014` (source-only: no public-dispatcher or model run was authorised); ruleset `standard` (`CANONICAL` ruleset id); opening scenario `CANONICAL_OPENING_ID` (standard opening, yearIndex 0); horizon 365 days with week 30 in March. Source-derived arithmetic is **source-verified**; prior dated reports are **committed-artifact**; no claim in this folder is **runtime-probed** because no fixed-seed dispatcher probe was authorised. `bun test`, the full check chain and live model providers were not run. A helper, constant, notice or state field with no live caller is not an implemented loop.

## Complete trace

`hire-contractor.ts:199-237` returns `ENABLING_TOOL_REQUIRED` for immediate plant/drill; `:990-1005` for productless spray; `:728-739` for lotless haul; `:636` sets `nextEnablingTool:'haul_load'` for recorded-only bookings. `observe-views.ts:2920-3184` publishes per-booking stage, enabling tool, remaining capacity and next-action hints; `observe-alerts.ts#noticeEnablingTool` and `NOTICE_TOOL_BY_CODE` (`observe-alerts.ts:2215` maps `ENABLING_TOOL_REQUIRED`→`spray_field`) make alerts actionable.

## Evidence matrix

| Gate | Source symbol | What current source shows | Evidence class |
| --- | --- | --- | --- |
| Exposed | `observe-views.ts:2920-3184` | Quotes/bookings in read tools | source-verified |
| Reachable | `standStage`/`enablingApplied` at `:2926-2991` | Booked stage disclosed | source-verified |
| Executed | `noticeEnablingTool` | Alerts carry enabling tools | source-verified |
| Effective | actionable next tool | Next action actionable | source-verified |
| Observable and recoverable | specific refusal codes | Specific refusal codes | source-verified |
| Settled and durable | read-only observation | Read-only observation | source-verified |
| Repeatable and economical | same state → same view | Same state same observation | source-verified |

## Stage verdict

**Partially functional.** Verdict reflects the stage-specific evidence above; see `findings-and-fixes.md` for ranked gaps.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. Low quote-surface/rounding drift remains; no High or Critical finding is open. Post-remediation context: Booked-spray application gate — `coop-system.ts#boundSprayApplication` requires a completed `spray_field` order with matching field and bookingId. Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/application-constraints.ts#sprayDriftDecision`, `src/farmbench/engine/application-constraints.ts#carryoverPlantBackDays`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
