# Verification - 36 roll cancel force majeure farmer

## Verdict

**Functional with material defects** - 1 High, 4 Medium, 2 Low, 0 Critical. All findings are source-verified; none is a runtime observation from this batch.

## Evidence classes used

| Class | Meaning |
| --- | --- |
| Source-verified (chain) | `file.ts#symbol` plus the live-caller chain. |
| Source-verified (scan) | Single-pass reference scan over `src/**/*.ts`. |
| Test source | A checked-in test read as evidence of intent, never executed. |
| Checked-in artifact | `docs/reference/scripted-year-baseline.json`, read as text, not regenerated. |

## What was read

- Design docs: `README.md`; `lat.md/marketing-channels.md`, `lat.md/compliance-trade.md`, `lat.md/events-markets.md`, `lat.md/finance.md`, `lat.md/scoring.md`.
- Source: `src/farmbench/tools/registry/advanced-systems.ts` (roll/cancel/claim tools), `src/farmbench/engine/marketing-contracts.ts` (full), `src/farmbench/engine/marketing-plan.ts` (excused terms), `src/farmbench/engine/info-state.ts` (excused statuses), `src/farmbench/engine/calibrated-finance.ts` (fee bands), `src/farmbench/engine/market-system.ts` (delivery and relief settlement), `src/farmbench/tools/registry/quotes.ts` (contract reads), `src/farmbench/tools/registry/compliance.ts` (force-majeure file/read), `src/farmbench/engine/observe-views.ts`, `src/farmbench/tools/registry.ts`, `src/farmbench/runner/dispatcher.ts`.
- Tests read as evidence (not run): `tests/unit/engine/enh-slice-09.test.ts`, `tests/unit/engine/enh-slice-09b.test.ts`, `tests/unit/tools/wave-b-coop-hedging-fixes.test.ts`, `tests/unit/w4-marketing.test.ts`, `tests/unit/engine/p0-contracts-integrity.test.ts`.

The non-test `lat.md` corpus is about 1.15 MB; this audit read the focus docs and directly relevant sections of the others, and grepped all of them for roll/cancel/force-majeure references. No claim depends on an unread document.

## What was deliberately not done (batch rules)

- No test runner, no single test file.
- No dispatcher probe, app start or live model provider.
- No `lat check` or full check chain. `lat search` returned no results (no embedding key configured); direct reads were used.
- No source, test, catalog, configuration or `lat.md/` edit.
- No EIO path errors occurred.

## Runtime status

The three tools are **not re-probed**. Unit tests cover them but were not executed; the checked-in 365-day baseline has no roll/cancel/force-majeure scenario. [stage-07-dispatcher-probe.md](stage-07-dispatcher-probe.md) lists the assertions a future `--seed 1` probe should make.

## Reproducing the findings without running the game

1. Read `roll_forward_contract` (`advanced-systems.ts:1307-1468`) and compare the written price (`:1426-1431`) with `structuredPayoffCents` (`:1457-1464`) and the min-price settlement rule (`marketing-contracts.ts:1131-1132`).
2. Read `cancel_forward_contract` (`advanced-systems.ts:1653-1822`) and `contractCancelOutcome` (`marketing-contracts.ts:1588-1641`).
3. Read `claim_force_majeure` (`advanced-systems.ts:1824-1915`) and the force-majeure writer/readers (`marketing-contracts.ts:239-301`; `market-system.ts` scan).
4. Scan `state.forceMajeure` writes to confirm the record is never cleared.
