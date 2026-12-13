# Verification - 37 co-op patronage farmer

## Verdict

**Functional with material defects** - 0 High, 3 Medium, 3 Low, 0 Critical. All findings are source-verified; none is a runtime observation from this batch.

## Evidence classes used

| Class | Meaning |
| --- | --- |
| Source-verified (chain) | `file.ts#symbol` plus the live-caller chain. |
| Source-verified (scan/arithmetic) | Reference scan over `src/**/*.ts` or arithmetic on published constants. |
| Test source | A checked-in test read as evidence of intent, never executed. |
| Checked-in artifact | `docs/reference/scripted-year-baseline.json`, read as text, not regenerated. |

## What was read

- Design docs: `README.md`; `lat.md/marketing-channels.md`, `lat.md/community-welfare.md`, `lat.md/finance.md`, `lat.md/scoring.md`, `lat.md/tool-catalog.md`.
- Source: `src/farmbench/engine/coop.ts` (full), `src/farmbench/engine/coop-system.ts` (co-op sections), `src/farmbench/engine/finance/transfers-night.ts` (`patronageNight`, taxable income), `src/farmbench/engine/finance/lending-night.ts` (call/failure order), `src/farmbench/engine/finance-system.ts`, `src/farmbench/tools/registry/finance.ts` (co-op tools), `src/farmbench/tools/registry/community.ts` (`deliver_to_coop`), `src/farmbench/engine/observe.ts` and `observe-views.ts` (co-op readouts), `src/farmbench/engine/scoring.ts` (co-op NAV pricer), `src/farmbench/engine/state/invariants.ts` (`assertCoopState`), `src/farmbench/tools/registry.ts`, `src/farmbench/runner/dispatcher.ts`.
- Tests read as evidence (not run): `tests/unit/sales-tails-coop.test.ts`, `tests/unit/tools/wave-c-coop.test.ts`, `tests/coop-call.test.ts`, `tests/unit/engine/enh-night-exactly-once.test.ts`, `tests/unit/engine/p0-energy-ecosystem-integrity.test.ts`.

The non-test `lat.md` corpus is about 1.15 MB; this audit read the focus docs and directly relevant sections of the others, and grepped all of them for co-op/patronage/equity references. No claim depends on an unread document.

## What was deliberately not done (batch rules)

- No test runner, no single test file.
- No dispatcher probe, app start or live model provider.
- No `lat check` or full check chain. `lat search` returned no results (no embedding key configured); direct reads were used.
- No source, test, catalog, configuration or `lat.md/` edit.
- No EIO path errors occurred.

## Runtime status

The co-op loop is **not re-probed**. The checked-in 365-day baseline is seed 1 but has no co-op scenario; the Night patronage tests inject a state the delivery path cannot produce (C37-01). [stage-08-settlement-and-evidence.md](stage-08-settlement-and-evidence.md) lists the acceptance criteria for a future probe.

## Reproducing the findings without running the game

1. Read `deliver_to_coop`'s patronage block (`community.ts:742-783`) and its `coop` update (`:807-818`), then `patronageNight`'s eligibility (`transfers-night.ts:83-86`).
2. Read `leave_coop` (`finance.ts:2410-2476`) and the call gates (`coop-system.ts:341-354`; `finance.ts:2120-2127`).
3. Follow `coopCallDebtKey` from `applyCoopCallDefault` (`coop-system.ts:185-238`) to `pay_coop_call` (`finance.ts:2496-2500`).
4. Read `record_coop_failure` (`finance.ts:2379-2403`) and `join_coop`'s cooldown (`:2023-2038`).
5. Read the NAV pricer (`scoring.ts:327-328`) with `coopEquityValueCents` (`coop.ts:134-145`).
