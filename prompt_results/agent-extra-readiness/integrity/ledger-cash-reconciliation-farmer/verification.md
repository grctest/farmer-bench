# Verification

Re-verified on 2026-12-29 against the current `src/` and `lat.md/` tree.
This pass combines static source/doc checks with a fixed-seed dispatcher probe
(`seed 1`) and the committed seed-1 reference artifact.

Evidence classes: `runtime-probed`, `source-verified`, `doc-verified`, `not-probed`.

## Runtime probe

- Script: `probes/probe-ledger-cash.seed1.ts`
- Output: `probes/probe-ledger-cash.seed1.out`
- Entry point: `createRun({ seed: '1' })` → `createSession` → `invokeTool`
  (public dispatcher); `assertLedgerBalanced`, `accountBalanceCents`,
  `assertStateInvariants` and `stateInvariantVerdicts` imported directly for the
  boundary checks.
- Command:
  `bun prompt_results/agent-extra-readiness/integrity/ledger-cash-reconciliation-farmer/probes/probe-ledger-cash.seed1.ts`

### What the probe executed

1. **Orientation** — `get_observation`, `get_finance`, `get_balance_sheet` at
   day 1 morning before any posting.
2. **Spot cash posting** — `sell_machine` (`utility_tractor_75`), comparing
   `finance.cashCents` and `accountBalanceCents(ledger,'cash')` before/after and
   inspecting the ledger posting.
3. **Receivable posting** — `sign_marketing_contract` (`type: deferred_pay`,
   1,000 bu corn, delivery day 1 afternoon, payment day 5), confirm the delivery
   debits `receivables` and credits `crop_sales` with cash unchanged, then let
   the evening tick of day 5 settle `cash`/`receivables`.
4. **Deferred pay and term loans** — `borrow_operating_line` (500,000c) and
   `request_credit` (`equipment_term`, 1,000,000c request → 800,000c approved,
   day-13 disbursement), then jump the clock to the disbursement day and run the
   Night lending pass.
5. **Night reconciliation** — three `end_phase` transitions and the automatic
   Night pass; measure after each and run `assertStateInvariants`.
6. **Balance computation** — compare `accountBalanceCents` and the `cash`
   account row against `finance.cashCents`.
7. **Hub assertion** — corrupt `finance.cashCents` and a ledger account row on
   copies and confirm `assertStateInvariants` / `assertLedgerBalanced` throw.
8. **Committed year evidence** — read
   `docs/reference/scripted-year-baseline.json` and check the seed-1 attempt and
   all mechanic-scenario `ledgerBalanced` flags.

### Probe setup (not finance state)

The probe makes three setup-only changes, documented so the evidence is honest:

- adds one synthetic `corn` inventory lot (`L-PROBE-CORN`, 5,000 bu, `US No. 1`)
  so the deferred-pay contract has grain to deliver;
- jumps `state.clock` to day 5 morning after delivery, and to the credit
  disbursement day (day 13) before the Night lending pass.

Neither setup touches `state.finance`, `state.ledger` or any ledger account.
The probe never invokes a model provider.

### Observed result

- `allReconciled: true` across every measured point (43 postings, 15 days).
- Spot sale: `finance.cashCents` and ledger cash both moved by exactly 312,375c.
- Deferred pay: delivery posted `receivables +460,000 / crop_sales +460,000` with
  cash unchanged; the day-5 evening tick posted
  `cash +460,000 / receivables -460,000` and cleared the contract to `settled`.
- Term loan: the day-13 Night pass posted
  `cash +800,000 / term_loan +800,000`; `term_loan` ledger balance equalled the
  `finance.termLoans` sum (800,000c).
- Hub tamper test: +1c on `finance.cashCents` throws
  `ledger cash must equal the finance cash balance`; +1c on the `cash` account row
  throws `ledger does not balance: debits 13131570 != credits 13131569`.
- Committed baseline: 12/12 seed-1 mechanic scenarios report
  `ledgerBalanced: true`; `pulse_grain_sale` (seed 1) shows `sell_spot` OK and
  `targetValueFlowCents: 46000`.

### Limitation

A full 365-day live dispatcher year was not run in this environment: a single
simulated day costs roughly 10–60 s of wall-clock here, so a year-scale run is
impractical. Year-scale claims rest on (a) the committed seed-1 reference
artifact `docs/reference/scripted-year-baseline.json` (per-scenario
`ledgerBalanced: true`) and (b) live `--seed 1` probing out to day 15 covering
every posting type in the reconciliation lens. The seed-1 baseline itself is not
profitable (`profitCents: -23045970`, `harvestedCropLots: 0`); profitability is
outside this narrow reconciliation lens and is recorded only as context.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Occurrences in `src/farmbench` |
|---|---|---|---|---|
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes | 516 |
| `src/farmbench/engine/ledger.ts#accountBalanceCents` | yes | yes | yes | 511 |
| `src/farmbench/engine/ledger.ts#assertLedgerBalanced` | yes | yes | yes | 9 |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | 28 |
| `src/farmbench/engine/state/invariants.ts#assertSummaryInvariants` | yes | yes | yes | 3 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 23 |
| `src/farmbench/engine/marketing-contracts.ts#settleDueForwardContracts` | yes | yes | yes | 6 |
| `src/farmbench/engine/finance.ts#settleDueCreditDisbursements` | yes | yes | yes | 3 |

Live-caller chains checked:

- `assertLedgerBalanced` ← `postLedgerEntry` (`ledger.ts:264`) on every append,
  `closePeriod` (`ledger.ts:614`), `assertLedger` (`invariants.ts:1311`),
  `runner/scripted.ts:984`, `_elysia/app/src/routes/runs.ts:908`.
- `accountBalanceCents` ← `assertLedger` / `assertSummaryInvariants` equality
  checks (`invariants.ts:286,1312`), plus 500+ engine/tool callers.
- `assertStateInvariants` ← dispatcher (`dispatcher.ts:1660`) after every
  state-changing tool call, `tick.ts:122` when validate is on, snapshot/read
  paths (`snapshot-storage.ts:378`, `run-manifest.ts:119`,
  `run-store.ts:1114`), `cli/commands/verify-run.ts:28`, `facade.ts:337`.
- `assertSummaryInvariants` ← `tick.ts:109` on every tick.
- `settleDueForwardContracts` ← `market-system.ts:569` (live market tick).
- `settleDueCreditDisbursements` ← `lending-night.ts:113` (live Night pass).

## Source files cited

- `src/farmbench/engine/ledger.ts` — present
- `src/farmbench/engine/state/invariants.ts` — present
- `src/farmbench/engine/tick.ts` — present
- `src/farmbench/runner/dispatcher.ts` — present
- `src/farmbench/engine/facade.ts` — present
- `src/farmbench/engine/observe.ts` — present
- `src/farmbench/engine/marketing-contracts.ts` — present
- `src/farmbench/engine/market-system.ts` — present
- `src/farmbench/engine/finance.ts` — present
- `src/farmbench/engine/finance/lending-night.ts` — present
- `src/farmbench/tools/registry/finance-credit.ts` — present
- `src/farmbench/tools/registry/finance.ts` — present
- `src/farmbench/tools/registry/markets.ts` — present
- `src/farmbench/tools/registry/markets-tool-sell-spot.ts` — present
- `src/farmbench/tools/registry/finance-tax.ts` — present
- `src/farmbench/tools/registry/observe.ts` — present
- `src/farmbench/tools/registry/machinery.ts` — present
- `src/farmbench/tools/input-schema-fallbacks.ts` — present
- `src/farmbench/tools/input-schema-fallbacks.json` — present
- `docs/reference/scripted-year-baseline.json` — present

## `lat.md` references

| Reference | Resolved |
|---|---|
| `lat.md/finance.md#Ledger` | yes |
| `lat.md/finance.md#Night settlement` | yes |
| `lat.md/invariants.md#Invariant hub` | yes |
| `lat.md/finance-night.md` | yes |
| `lat.md/validity.md` | yes |

## Summary

- Anchors checked: 8; missing: 0; zero-caller: 0; unexported: 0.
- Runtime probe: completed; `allReconciled: true`; hub tamper checks throw.
- Year-scale evidence: committed seed-1 baseline (12/12 `ledgerBalanced: true`).
- Not probed: a full 365-day live dispatcher year (cost limitation).


## Post-implementation verification (2026-12-31)

Re-ran the audit probe and targeted regression tests after implementing F-01
through F-04. No `lat.md` edits were made, so `lat check` was not needed.

### Commands and results

| Command | Result |
|---|---|
| `bun prompt_results/agent-extra-readiness/integrity/ledger-cash-reconciliation-farmer/probes/probe-ledger-cash.seed1.ts > /tmp/probe-ledger-cash.current.out` | PASS (pre-fix rerun; `allReconciled: true`, observation lacked the new fields) |
| `bun test tests/unit/engine/ledger-cash-observation-surface.test.ts` | PASS — 5/5 tests |
| `bun test tests/unit/engine/every-tick-validation.test.ts tests/unit/engine/invariant-hardening.test.ts` | PASS — 18/18 tests |
| `bun test tests/unit/engine/ledger-invariant-journal.test.ts` | PASS — 5/5 tests |
| `bun test tests/unit/engine/observe-cache.test.ts tests/unit/engine/enh-wave-a-basis-bearing.test.ts` | `observe-cache` 4/4 pass; `enh-wave-a-basis-bearing` 2 failures, unrelated pre-existing basis-label gaps (`herds[0].welfare`, `rumours[*].confidence`, catalogue/weather forecast numbers — none involve the changed finance/ledger fields) |
| `bunx biome check --write tests/unit/engine/ledger-cash-observation-surface.test.ts` | PASS (formatting) |
| `bunx biome check src/farmbench/engine/observe.ts src/farmbench/tools/registry/observe.ts src/farmbench/tools/registry/finance-credit.ts src/farmbench/engine/state/invariants.ts tests/unit/engine/ledger-cash-observation-surface.test.ts` | PASS |
| `bun test tests/unit/engine/ledger-cash-observation-surface.test.ts` (post-format rerun) | PASS — 5/5 tests |
| `bun prompt_results/agent-extra-readiness/integrity/ledger-cash-reconciliation-farmer/probes/probe-ledger-cash.seed1.ts > prompt_results/agent-extra-readiness/integrity/ledger-cash-reconciliation-farmer/probes/probe-ledger-cash.seed1.after-fix.out` | PASS — `allReconciled: true`, new fields present |

### New regression coverage

`tests/unit/engine/ledger-cash-observation-surface.test.ts` covers:

1. `buildObservation` publishes `ledgerCashCents`, `cashReconciled`,
   `receivablesCents` and `accountsPayableCents`.
2. `get_finance` mirrors all four fields.
3. An open receivable appears in the observation with cash unchanged.
4. `request_credit` returns `cashCents` equal to the ledger cash balance after
   the down payment.
5. `assertSummaryInvariants` rejects a balanced forged account row with
   `ledger account cash does not match its journal`.

### Fresh probe evidence

`probes/probe-ledger-cash.seed1.after-fix.out` (seed 1):

- `orientation.observationFinance`:
  `{ cashCents: 10000000, ledgerCashCents: 10000000, cashReconciled: true,
  receivablesCents: 0, accountsPayableCents: 0, ... }`.
- `orientation.getFinance` includes the same four fields plus the existing
  ledger slice.
- `deferredPayAndTermLoans.creditData.cashCents: 11065648` (post-down-payment
  ledger cash).
- `final.allReconciled: true`; final ledger balanced and hub `{ ok: true }`.

The original seed-1 probe output (`probe-ledger-cash.seed1.out`) is retained
unchanged as historical audit evidence; the new file records the post-fix run.
