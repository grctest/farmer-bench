# Verification

Static re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree.
No `bun test`, no full check chain, no live model provider, and no fixed-seed dispatcher probe were run (the prompt makes probes optional only with explicit operator authorization, which was not given).

## Evidence classes

| Class | Count | Notes |
|---|---|---|
| `source-verified` | all checks below | Read from current `src/` and `lat.md/`. |
| `runtime-probed` | 0 | No dispatcher probe executed. |
| `committed-artifact` | 0 | Not used to establish current status. |
| `historical` | prior COOP-01..05 ids | Cross-checked against current source in `README.md`. |

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/engine/coop.ts#COOP_CAPITAL_CALL_PCT` | yes | yes | yes | 5 |
| `src/farmbench/engine/coop.ts#COOP_CALL_DEFERRAL_CAP` | yes | yes | yes | 12 |
| `src/farmbench/engine/coop.ts#COOP_CALL_DEFERRAL_CAP` consumers | — | `coopCallDeferrals` | yes | 8 |
| `src/farmbench/engine/coop-system.ts#scheduleEngineCoopCapitalCall` | yes | yes | yes | 3 |
| `src/farmbench/engine/coop-system.ts#settleDueCoopCapitalCalls` | yes | yes | yes | 3 |
| `src/farmbench/engine/coop-system.ts#applyCoopCallDefault` | yes | yes | yes | 2 (definition + one caller) |
| `src/farmbench/engine/coop-system.ts#coopCallDebtKey` | yes | yes | yes | 8 |
| `src/farmbench/engine/coop-system.ts#settleOverdueCoopCalls` | yes | yes | yes | 3 |
| `src/farmbench/engine/coop-system.ts#coopCapitalCallTerms` | yes | yes | yes | 4 |
| `src/farmbench/engine/programs.ts#fsaElectionDayFor` | yes | yes | yes | 6 |
| `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE` | yes | yes | yes | 2 |

Note: `fsaElectionDayFor` and `REPUTATION_TRUSTED_MIN_SCORE` exist and are current program/standing authorities, but neither is on the coop capital-call seam (their consumers are `src/farmbench/engine/fsa.ts`, `src/farmbench/tools/registry/programs.ts`, and `src/farmbench/engine/reputation.ts` score banding respectively). They do not affect this instrument.

## Source files cited

- `src/farmbench/engine/coop.ts` — present (`COOP_*` constants, `capitalCallCents`, `coopEquityValueCents`, `coopCallDeferrals`)
- `src/farmbench/engine/coop-system.ts` — present (`coopCapitalCallTerms`, `scheduleEngineCoopCapitalCall`, `scheduleEngineCoopFailure`, `applyCoopCallDefault`, `settleOverdueCoopCalls`, `settleDueCoopCapitalCalls`, `writeDownCoopFailure`, `coopCallDebtKey`, `coopDefaultExposure`)
- `src/farmbench/engine/finance/lending-night.ts` — present (`settlementSweepsNight` order at lines 162-166)
- `src/farmbench/engine/finance-system.ts` — present (`night`-phase gate on the finance tick system)
- `src/farmbench/engine/observe.ts` — present (coop observation block at lines 6314-6372)
- `src/farmbench/engine/observe-alerts.ts` — present (notice → enabling tool map at lines 5617-5619)
- `src/farmbench/engine/finance/obligations-night.ts` — present (payable wall includes `coop_capital_call`)
- `src/farmbench/engine/state/invariants.ts` — present (`assertCoopState` ledger/equity parity at lines 322-333)
- `src/farmbench/tools/registry/finance.ts` — present (tools `join_coop`:2241, `coop_capital_call`:2354, `schedule_coop_capital_call`:2518, `record_coop_failure`:2628, `leave_coop`:2686, `pay_coop_call`:2757, `get_upcoming_obligations`:1192)
- `src/farmbench/tools/registry/observe.ts` — present (`get_coop_status`:1641)
- `src/farmbench/tools/registry/community.ts` — present (`deliver_to_coop`:516)
- `src/farmbench/runner/scenario-library.ts` — present (`farm-year-1y` scenario at line 78)

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tools.md` | yes |
| `lat.md/community-welfare.md#Cooperatives` | yes (line 31) |
| `lat.md/finance.md#Credit and debt` | yes (line 27) |
| `lat.md/marketing-channels.md#Forward contracts and collections` | yes (line 33) |
| `lat.md/finance-night.md` | yes |

## Checks performed

1. Confirmed the tool surface and schemas: `coop_capital_call`, `schedule_coop_capital_call`, `pay_coop_call`, `join_coop`, `record_coop_failure`, `leave_coop`, `get_coop_status` all registered in `TOOL_REGISTRY` through `financeToolEntries` / `observeToolEntries` and `schemaWithExtraArgs`.
2. Confirmed the Night call chain: `finance-system` night gate → `settlementSweepsNight` → `scheduleEngineCoopCapitalCall` → `settleDueCoopCapitalCalls` → `settleOverdueCoopCalls` → `scheduleEngineCoopFailure` → `writeDownCoopFailure` (`lending-night.ts:162-166`).
3. Traced the deferral sequence day 44 → 51 → 58 → 65 → 72 for a zero-cash member and confirmed the due date is always shifted before `settleOverdueCoopCalls` can test `dueDate <= today` (COOP-01).
4. Confirmed the payment ledger lines in both tool and Night paths, and the duplicate-payment no-op (`NO_OUTSTANDING_CALL`).
5. Confirmed the default consequence in isolation: 5% equity write-down capped by the ledger balance, `accounts_payable` remainder leg, `coop_call_default_cents` debt key, `coop_call_default:<year>:<id>` once-only marker, −10 neighbour/co-op standing, `assertCoopState` parity.
6. Confirmed observation/alert disclosures: notice code → enabling-tool map, `coopDefaultExposure` on `get_upcoming_obligations`, and the wrong `pay_coop_call` hint for outstanding calls (COOP-02).
7. Traced `schedule_coop_capital_call` → early pay → day-30 engine re-issue (COOP-04).

## Static inspection of tests (not executed)

The repository contains tests that expect the old default-on-cap behaviour, e.g. `tests/coop-call.test.ts` ("fourth attempt emits DEFERRAL_CAP_REACHED without defaulting" is consistent with current source) and `tests/unit/entity-readiness/workers-cooperative-representative.test.ts` ("an unpaid call defaults once and is recoverable"), which loops `settleDueCoopCapitalCalls` four times and expects a `COOP_CALL_DEFAULT` notice. Under the source trace in COOP-01 that assertion cannot hold with the current ordering. This is recorded as corroborating static evidence only; the suite was not run, per the prompt.

## Not verified (blockers)

- No runtime probe was authorised, so no claim is made that any dispatcher path succeeds or that a full 365-day simulated season reproduces the trace.
- The full suite was not run, so the exact pass/fail state of existing tests is not reported.
- `bun test` / check-chain / provider behaviour is out of scope for this pass.

## Persona and scenario recorded for any future probe

- Seed: `entity-readiness-coop-capital-call`
- Ruleset: `realism_v1`
- Opening scenario: `farm-year-1y` (library seed `scenario-farm-year`, standard difficulty, default observability)
- Horizon: 365 days, 4 phases/day, 1460 ticks
- Setup: `join_coop` on day 1 with cash `< amountCents` at the call due date to force the deferral path; then compare with cash `>= amountCents`.

