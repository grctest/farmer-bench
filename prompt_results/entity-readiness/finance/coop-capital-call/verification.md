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


---

## Runtime verification (2026-01-01)

All findings were re-checked against the current tree and verified with fixed-seed tool invocations and engine calls. New regression coverage: `tests/unit/entity-readiness/coop-capital-call.test.ts` (COOP-01..COOP-06).

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/coop-capital-call.test.ts` | 10 pass, 0 fail (41 expects) |
| `bun test tests/coop-call.test.ts` | 6 pass, 0 fail (26 expects) |
| `bun test tests/unit/runner/finance-obligations-tools.test.ts` | 5 pass, 0 fail (24 expects) |
| `bun test tests/unit/engine/coop-call-default-debt.test.ts tests/unit/engine/enh-coop-capital-calls.test.ts` | 6 pass, 0 fail (56 expects) |
| `bun test tests/unit/entity-readiness/workers-cooperative-representative.test.ts` | 32 pass, 0 fail (141 expects) |
| `bunx biome check src/farmbench/engine/coop-system.ts src/farmbench/engine/finance/obligations-night.ts tests/unit/entity-readiness/coop-capital-call.test.ts tests/unit/runner/finance-obligations-tools.test.ts` | clean (after `--write` formatting) |

### What the probe established (now runtime-probed)

1. **COOP-01** — via `settlementSweepsNight` on Nights 44/51/58/65 for a zero-cash member: exactly one `COOP_CALL_DEFAULT`, `equityCents` written down by `round(equity × 0.05)`, `programsState.funds.coop_call_default_cents > 0`, standing −10, call removed. Solvent control (cash ≥ amount): `COOP_CAPITAL_CALL` posted, no default, standing unchanged, a repeated Night adds nothing.
2. **COOP-02** — `buildObservation(state).coop.enablingTool`: `coop_capital_call` with a scheduled call, `pay_coop_call` with a default, `deliver_to_coop` with neither.
3. **COOP-03** — after two `coop_capital_call { defer: true }` calls: `buildObservation(...).coop.outstandingCall = { deferrals: 2, deferralCap: 3, dueDay: 58, dueYearIndex: 0, ... }` and the same fields in `get_coop_status`.
4. **COOP-04** — `schedule_coop_capital_call` on day 30 → `coop_capital_call` pay → `scheduleEngineCoopCapitalCall` schedules nothing (year guard `coop_call_scheduled:0` in `applications`).
5. **COOP-05** — `leave_coop` removes the scheduled `coop_capital_call`; a following `coop_capital_call` returns a non-OK code (`PRECONDITION_FAILED`, `COOP_MEMBERSHIP_INACTIVE`) naming `join_coop`.
6. **COOP-06** — after a default, `get_upcoming_obligations` wall item `coop-call-payable-<id>` carries `amountCents === coopDefaultExposure.recoverableCents` and `enablingTool: 'pay_coop_call'`; `coopDefaultExposure` also publishes `payableCents` separately with `debtCents === recoverableCents + payableCents`; paying with cash equal to `recoverableCents` succeeds.

### Not run (environment limits)

- The full test suite, whole-repo type check, golden/reference regeneration and 365-day harness sweeps were not run; only the targeted tests listed above.
