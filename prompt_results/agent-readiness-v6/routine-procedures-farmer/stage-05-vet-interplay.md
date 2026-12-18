# Stage 5 — Vet interplay

**Question (prompt §3.5):** Trace `call_vet`, `pregnancy_check`, `assist_birth`, and `treat` alongside routine work, including ledger-derived cash and shared withdrawal state.

**Stage verdict: Fully functional (static).** All four vet-path actions are live handlers that post fees from `finance.cashCents` re-derived from the freshly posted ledger, and `treat`/routine complications share the one treatment/withdrawal authority. Runtime dispatcher success not re-probed.

## Gate assessment

| Gate | Verdict | Note |
|---|---|---|
| Exposed | Pass | All four are actions of the single `manage_livestock` tool, dispatched through `HUSBANDRY_ACTION_HANDLERS` (`registry-livestock-husbandry.ts:1595-1599`). `call_vet` requires a vet script with enabling tool `issue_vet_script` (registered at `animal-care.ts:1530`). |
| Reachable | Pass | Cash/certificate/due-window prerequisites are checked in-handler with named enabling tools; `issue_vet_script`, `borrow_operating_line` are registered. |
| Executed | Pass (static) | Handler → engine helper → ledger/health writes on the same replacement state. |
| Effective | Pass | Vet call clears disease and lifts health; pregnancy check records a bounded outcome; assist birth books a method-priced calving; treat records a precision-validated treatment course. |
| Observable & recoverable | Pass | Specific codes (`VET_SCRIPT_REQUIRED`, `INSUFFICIENT_FUNDS`, `VALIDATION_ERROR`, `WITHDRAWAL_TOO_SHORT`, `NOT_DUE`) with enabling tools and published method/risk data. |
| Settled & durable | Pass | All post balanced `veterinary`/`cash` ledger entries and re-derive `finance.cashCents` from `accountBalanceCents`, satisfying the next-tick cash/ledger invariant. |
| Repeatable & economical | Pass | Each call is bounded/priced; same-tick duplicate care claims are guarded downstream (`careTaskClaimedThisTick` for `pen_cleaning`). |

## Complete trace

- **`call_vet`** — `engine/livestock/call-vet.ts#callVetLivestock (L23-100)`: requires `vetScriptFor(...,'vet_visit')` else `VET_SCRIPT_REQUIRED` + `enablingTool:'issue_vet_script'` (L31-37); refuses a full-health/no-disease herd (L38-44); fee = `8000c * reputationServiceFeeMultiplier(getReputationScore(state, COUNTERPARTY.vet))` (L45-53); cash guard (L54-60); posts debit `veterinary`/credit `cash` (L61-69); `clearHerdDisease` + `healthPct + 10` (L70-74); re-derives cash from ledger and adjusts vet reputation once (L75-90). Registered handler `registry-livestock-husbandry.ts:1597`. **source-verified**
- **`pregnancy_check`** — `registry-livestock-husbandry.ts#pregnancyCheckLivestock (L680-768)`: flat 1,500c fee, cash guard with `borrow_operating_line` hint (L688-699); `recordHealthTaskOutcome(state, herdId, 'preg_check', bred?1:0, clock)` persists a bounded health-programme record (L719-729); posts balanced veterinary/cash ledger (L730-738); cash re-derived at L744-751; reports due-in-days and rebreeding status. **source-verified**
- **`assist_birth`** — `#assistBirthLivestock (L771-…)`: requires a due birth within 7 days (L786-800); `method ∈ jack|vet|section` with distinct fee ladder (L801-830); operator skill from `routineOperatorSkill` (L819-824) never caller; seeded jack-loss draw on `livestock` stream with `rngPhaseCoordinate(...,'assist_birth',herd.id)` (L847-866); posts fee ledger and re-derives cash (L868-876); records birth/movement. **source-verified**
- **`treat`** — `#treatLivestock (L987-…)`: parses product/dose/route/withdrawal args, calls `engine/livestock-husbandry.ts#assessTreatmentPrecision` (L1022-1036); refuses `WITHDRAWAL_TOO_SHORT` below the label minimum (L1052-1073); `withdrawalTicks = max(requestedWithdrawal, precision.withdrawalTicks)` (L1074-1080); animal scope validated and capped (L1083-1104); then `recordTreatment(...)` (`livestock-health.ts:145-173`). **source-verified**
- **Shared withdrawal truth** — `recordTreatment` returns a `TreatmentRecord` with `id = TRT-<group>-<tick>-<suffix>` and `withdrawalTicks`; `withdrawalTicksRemaining = max(0, startedTick + withdrawalTicks - currentTick)` (`livestock-health.ts:176-184`); `checkLivestockSaleAllowed` (L205-249) blocks on the longest outstanding course and can scope to `animalIds`. Routine complications write the same shape (`routine-husbandry.ts:285-294,342-344`). **source-verified**
- **Ledger / NAV** — every fee is a balanced posting on `veterinary`/`cash`; `finance.cashCents` re-derived from `accountBalanceCents(ledger,'cash')` in each handler (call-vet L76-83; preg-check L744-751; assist-birth L868-876). CHANGELOG records a prior fix: "veterinary fee postings derive cash from freshly posted ledger, so pregnancy checks, vet visits and assisted births no longer fail the next tick's cash invariant" — committed-artifact, corroborated by current source. **source-verified + committed-artifact**
- **Observations** — `get_herd_status` description promises withdrawal/treatment status and `WITHDRAWAL_ACTIVE`/`COHORT_MIXED_WITHDRAWAL` codes (`foundation.ts:140-141`); `herdWithdrawalClocks` publishes longest-remaining countdowns (`engine/observe-views.ts`); sale gate returns coded refusal + enabling tool. **source-verified**

## Evidence matrix

| Claim | Class | Source symbol / line | Result |
|---|---|---|---|
| `call_vet` posts balanced fee and re-derives cash | source-verified | `call-vet.ts:61-90` | Confirmed |
| `call_vet` names a real enabling tool | source-verified | `call-vet.ts:31-37`; `animal-care.ts:1530` | Confirmed |
| `pregnancy_check` persists a bounded outcome and settles cash | source-verified | `registry-livestock-husbandry.ts:719-751` | Confirmed |
| `assist_birth` uses state-derived operator skill and seeded risk | source-verified | `registry-livestock-husbandry.ts:819-876` | Confirmed |
| `treat` uses engine precision authority, not caller label | source-verified | `registry-livestock-husbandry.ts:1022-1080`; `livestock-husbandry.ts#assessTreatmentPrecision` | Confirmed |
| Routine and vet treatments share withdrawal gate | source-verified | `routine-husbandry.ts:284-294,342-344`; `livestock-health.ts:176-249` | Confirmed |
| Prior cash-invariant fix is present in current source | committed-artifact + source-verified | `CHANGELOG.md:171`; handlers above | Confirmed |

## Relevant findings

None new in this stage. Vet interplay is a positive, source-verified result.
