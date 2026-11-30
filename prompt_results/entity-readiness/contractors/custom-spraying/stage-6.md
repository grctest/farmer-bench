# Stage 6: Quality of service and enabling-tool gates

Verify that real work cannot bypass the quality/compliance gates that an owned operation must pass.

**Audit persona (fixed for every stage).** Seed `audit-rerun3-b014` (source-only: no public-dispatcher or model run was authorised); ruleset `standard` (`CANONICAL` ruleset id); opening scenario `CANONICAL_OPENING_ID` (standard opening, yearIndex 0); horizon 365 days with week 30 in March. Source-derived arithmetic is **source-verified**; prior dated reports are **committed-artifact**; no claim in this folder is **runtime-probed** because no fixed-seed dispatcher probe was authorised. `bun test`, the full check chain and live model providers were not run. A helper, constant, notice or state field with no live caller is not an implemented loop.

## Complete trace

Future work is bound to persisted truth: `coop-system.ts#boundSprayApplication:690-701` and `#boundPlantApplication:711-722` require a completed work order with matching field and `bookingId`; a harvested booking defers until `cropStand.stage === 'mature'` (`:1059-1106`). `settleDueContractorBookings` charges only after the bound effect exists (`:1107-1140`). Service-specific gate coverage is recorded in the stage verdict and findings.

Service-specific note: The booked path keeps all `spray_field` gates through `boundSprayApplication` (`coop-system.ts:690-701`); the immediate engine path bypasses them (SP-01). `ENABLING_TOOL_REQUIRED:2215` names `spray_field`.

## Evidence matrix

| Gate | Source symbol | What current source shows | Evidence class |
| --- | --- | --- | --- |
| Exposed | `ENABLING_TOOL_REQUIRED` codes | Gate codes published | source-verified |
| Reachable | `boundSprayApplication:690-701`; maturity gate `:1059-1106` | Enabling tool prerequisites | source-verified |
| Executed | `contractorBookingFieldEffect:750-801` | Work-order completion or deferral | source-verified |
| Effective | gate-specific engine writer | Quality gates on live path | source-verified |
| Observable and recoverable | `noticeEnablingTool` / `NOTICE_TOOL_BY_CODE:2215` | Missing gate names next tool | source-verified |
| Settled and durable | one charge after binding | No double charge | source-verified |
| Repeatable and economical | guard path defers/refuses | Guard path fails safely | source-verified |

## Stage verdict

**Not functional (immediate path).** Verdict reflects the stage-specific evidence above; see `findings-and-fixes.md` for ranked gaps.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. Low quote-surface/rounding drift remains; no High or Critical finding is open. Post-remediation context: Booked-spray application gate — `coop-system.ts#boundSprayApplication` requires a completed `spray_field` order with matching field and bookingId. Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/application-constraints.ts#sprayDriftDecision`, `src/farmbench/engine/application-constraints.ts#carryoverPlantBackDays`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
