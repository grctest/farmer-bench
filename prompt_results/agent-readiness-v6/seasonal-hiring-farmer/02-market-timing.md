# Stage 2 — Market timing (`hire_worker`)

**Goal:** `hire_worker` (`action=hire`, phase M/A/E) must expose role, candidate `index`, `seasonPhase`/`season_phase`, skill, wage, shift, reliability, certifications and comp aliases; trace seeded pool selection, surge pricing, hiring-cost ledger posting, headcount/duplicate-ID guards, and whether omitting skill/reliability truly binds the selected candidate rather than caller defaults.

**Stage status: Partially functional (source-verified).** The registered tool, handler, guards and ledger posting are live and non-destructive; **F-01 (High, previously H-02) is still open**: a hire with no candidate `index` still accepts caller-authored `reliabilityScore` (and derives `noShowProb` from it) instead of binding a seeded candidate.

## Public surface

| Item | Value |
|---|---|
| Tool / action | `hire_worker` / action `hire`, order 47 |
| Domain / phase | `labor` / `M/A/E` (no night hire) |
| Availability | `available: externalLaborAllowed` (`labour-management.ts:149`; `runConfig.allowExternalLabor !== false`) |
| Schema | generated closed fallback (`exportToolSchemas`); admits `role`, `skill`, `index`/`candidateIndex`, `seasonPhase`/`season_phase`, `hourlyWageCents`/`hourly_wage_cents`, `shiftHours`/`shift_hours`, `reliabilityScore`/`reliability_score`, `noShowProb`/`no_show_prob`, `certifications`/`certs`, `workersComp*`/`compCovered`, `escalationContact`/`escalation_contact`, `cdlExemptMiles`/`cdl_exempt_miles`, `workerId` (validated by introspection) |
| Handler | `labor.ts#laborToolEntries` invoke (`tools/registry/labor.ts:335-745`) |
| Result codes | `OK`, `VALIDATION_ERROR`, `HEADCOUNT_EXCEEDED`, `WORKER_ID_RESERVED`, `DUPLICATE_WORKER`, `CATALOG_REQUIRED`, `WAGE_OUT_OF_BAND`, `INSUFFICIENT_FUNDS` |

## End-to-end trace

| Gate | Trace | Exact symbol | Class |
|---|---|---|---|
| Exposed | single entry; provider-visible; schema admits every handler alias above | `TOOL_REGISTRY`, `exportToolSchemas`; verified by bun introspection | source-verified |
| Reachable | `externalLaborAllowed` (default true); no prerequisite domain; `M/A/E` | `labor.ts:339` (`available`) | source-verified |
| Headcount guard | `state.labour.workers.filter(employed).length >= OWNER_SPAN_OF_CONTROL` (10) → `HEADCOUNT_EXCEEDED` with `max`. The owner is not a stored worker record (`W-owner` is handled synthetically), so the cap is on hired hands. | `labor.ts:352-362`, `delegation.ts:38` | source-verified |
| Reserved / duplicate ids | `W-owner` → `WORKER_ID_RESERVED`; an existing id → `DUPLICATE_WORKER`; otherwise `W-<sequence>` | `labor.ts:349-352, 629-641` | source-verified |
| Role + wage band | role ∈ operator/field/livestock/logistics/foreman; band from catalog `labour.wage_bands` via `ROLE_WAGE_BAND`; missing bands → `CATALOG_REQUIRED`; wage outside `[min,max]` → `WAGE_OUT_OF_BAND` | `labor.ts:364-470`; `ROLE_WAGE_BAND` (`labour-management.ts:132`) | source-verified |
| Phase is state-derived | `seasonPhase = onboardingPhaseForDay(clock.day)` (planting 60–150, harvest 240–300, calving 1–40); a caller `seasonPhase` is discarded and echoed in `ignoredArgs` | `labor.ts:389-399`; `onboardingPhaseForDay` (`task-assignments.ts:174`) | source-verified |
| Seeded pool selection | `week = floor((day-1)/7)`; pool size 12–16 off-peak, 6–9 peak; `index` clamped to `[0, poolSize-1]`; `hireMarketCandidate` draws skill/reliability from the `labor.market` stream | `hireMarketPoolSize` (`labour-management.ts:628`), `hireMarketCandidate` (`:726`); `labor.ts:400-424` | source-verified |
| Skill ceiling | with an index: candidate skill (or `min(declared, candidate)`); without: `max(pool skill)`; over-ceiling declared values echoed in `ignoredArgs` | `labor.ts:426-463` | source-verified |
| **Reliability / no-show** | with an index: `min(declared, candidate.reliabilityScore)`; **without an index: caller's value (default 0.85) accepted up to 0.98**, then `noShowProb = 1 - reliabilityScore` | `labor.ts:539-575` | source-verified (F-01) |
| Wage ask | with index: `marketWageAskCents` clamped to band, overridden by caller (echoed); without index: default 2000 | `labor.ts:471-493` | source-verified |
| Certifications | non-empty `certifications`/`certs` rejected: `VALIDATION_ERROR` with `enablingTool: manage_workforce` | `labor.ts:497-514` | source-verified |
| Shift bounds | `shiftHours` in `(0, 12]` | `labor.ts:464-477` | source-verified |
| Cash gate + rollback | `cashCents < hiringCostCents` → `INSUFFICIENT_FUNDS` with `enablingTool: borrow_operating_line`, state unchanged | `labor.ts:600-613` | source-verified |
| Ledger posting | one balanced entry: `labor` debit / `cash` credit `hiringCostCents`; `finance.cashCents` reduced by the same amount; `extendedSystems.labourManagement.workers` reflects the roster | `labor.ts:683-716`; `postLedgerEntry` (`ledger.ts:150`) | source-verified |
| Surge pricing | `hiringCostCents(phase, reliability)` = 5000 × surge (planting 1.35 / harvest 1.4 / calving 1.25) × reliability upcharge (peak only, `1 + (0.85-rel)*0.5`); `urgencyPremiumCents = cost - 5000` echoed | `labour-management.ts:686-703` | source-verified |
| Persisted worker | `WorkerState` with `role`, `skill`, `hourlyWageCents`, `shiftHours`, `fatigue 0`, `payAccruedCents 0`, `employed true`, `certifications []`, `hiredDay`, `hiredYearIndex`, `morale 75`; seam carries `reliabilityScore`, `noShowProb`, `workersCompCovered` (default true) | `labor.ts:615-662` | source-verified |
| Onboarding reply | `onboardingDays` and `rampDaysRemaining` from `onboardingRampDays`/`onboardingRampDaysRemaining` using the day-derived phase | `labor.ts:737-746` | source-verified |
| Observation after hire | `crewHint`; `get_action_capacity.crew` grows; observation crew row publishes skill/reliability/morale/ramp | `observe.ts`, `capacityResourcesForState` | source-verified |
| Invariant | `assertLabourWorkers` validates unique ids, bounds on skill `[0.3,2]`, shift `(0,12]`, wage ≥ 0, fatigue `[0,100]`, pay ≥ 0 | `state/invariants-foundation.ts:405-451` | source-verified |

## Caller-economics check

- **Skill cannot be inflated** above the seeded pool ceiling in any path.
- **Wage cannot fall outside the catalog band**, and a named candidate's ask is the default.
- **Reliability can be inflated without an index** (F-01): `{reliabilityScore: 0.98}` with no `index` yields a 0.98-reliability, 0.02-no-show hand at base `$50` (also no market wage ask), while an indexed or seeded hand of the same week is capped at the drawn value. The `hiringCostCents` upcharge (peak only, only below 0.85) does not price a perfect hand.
- **Certifications, seasonPhase, noShowProb, cdlExemptMiles** are caller-supplied but are either rejected or discarded/derived, and echoed under `ignoredArgs` when discarded.

## Evidence matrix

| Check | Result | Class |
|---|---|---|
| Single registry entry; provider-visible; correct phase/domain | pass | source-verified |
| Schema admits every handler argument and alias (camel/snake) | pass (introspected) | source-verified |
| Candidate index bounds + seeded week/phase selection | pass | source-verified |
| Surge pricing + hiring-cost ledger posting once | pass | source-verified |
| Headcount cap (10), duplicate id, reserved owner id | pass | source-verified |
| Cash rollback on insufficient funds | pass | source-verified |
| Omitting skill binds the pool ceiling | pass | source-verified |
| Omitting reliability binds a seeded candidate | **fail (F-01)** | source-verified |
| Certifications rejected at hire | pass | source-verified |
| Runtime probe | not run | — |

## Post-remediation status (2026-12-31)

F-01 is implemented and verified. A bare (no-index) `hire_worker` now clamps `reliabilityScore` to the weekly pool's `marketReliabilityCeiling` (and echoes any discarded declared value in `ignoredArgs`), and the `manage_workforce` `hire` action reuses the same handler. The pre-remediation fail row above is historical; current check: pass. Regression: `tests/unit/agent-readiness-v6-seasonal-hiring-farmer.test.ts` F-01.
