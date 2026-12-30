# Verification

Re-derived on 2026-12-28 against the current working tree. No `bun test`, full check chain, live model
provider, or fixed-seed public-dispatcher probe was executed.

## Frame

- Seed `1`; standard ruleset; opening scenario `createRun` (year 0, day 1, morning); horizon 365 days;
  4 phases/day (`PHASE_WINDOWS`).
- Opening finance constants read from source: `STARTING_CASH_CENTS = 10_000_000`,
  `OPERATING_LINE_CENTS = 5_000_000`, opening debt 0, no loans (`src/farmbench/engine/scenario.ts`).
- Planned trigger: `insolvent` (holding NAV < 0 × 3 consecutive Nights); source-derived earliest
  terminal day is end of day 3 Night. Actual trigger day not runtime-observed.

## What was verified (source-verified)

| Check | Result |
|---|---|
| `src/farmbench/engine/fsa.ts` exports `isInsolvent`, `liquidationPriority`, `debtDischarge`, `insolvencyRecovery`, `fsaPaymentCents` | present |
| `src/farmbench/engine/scoring.ts` exports `bankruptcyReason`, `isBankrupt`, `scoreFarmRun`, `terminalSettlementPayout`, `forcedWindowDeadline` | present |
| Callers of `terminalSettlementPayout` (non-test) | `get_insolvency_status`, `attempt.ts#terminalSettlementPosting` only |
| Callers of `terminalSettlementPosting` | `executeAttempt` only (manifest payload; no `postLedgerEntry`) |
| Callers of `debtDischarge` | `insolvencyRecovery` only (pure fold) |
| Night writers of trigger fields | `serviceDueTermLoans` (`defaultedLoanId`), `covenantsNight` (`negativeCashDays`, `insolventDays`, `mandatoryPaymentFailure`), `obligations-night` (`paymentFailureCandidate`) |
| Freeze guard | `dispatcher.ts#invokeToolCore` → `isTerminatedCallBlocked`; `facade.ts#endPhase` early return; `phase-advance.ts#advanceSleepDays` break |
| Ledger invariants | `assertLedger`: ledger cash == `finance.cashCents`; ledger `term_loan` == sum of `termLoans` |
| `lat.md` anchors read | `information-programs#Insolvency and support`, `finance#Obligations, tax, and bankruptcy`, `finance#Ledger`, `finance#Night settlement`, `finance#Credit and debt`, `scoring#NAV and outcomes`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`; all resolve |

## Tool-schema extraction (source-verified; no dispatcher call)

Ran `bun -e "import { exportToolSchemas } from './src/farmbench/tools/registry.ts' …"` and inspected the
emitted schemas.

- `get_insolvency_status`: `domain:'finance'`, `action:'get_insolvency_status'`, `phase:'*'`,
  `readOnly:true`. Generated closed input schema properties: `days, fromDay, limit, mode, order_id,
  toDay, yearIndex, zone_id, dry_run` (handler ignores all args). `outputSchema` is the generic
  `{ok, code, data, stateHash, navCents}` object — the tool's own fields live in `data`.
- `get_fsa_payment`: generated input schema properties: `crop_id, cursor, days, from_day, limit, mode,
  program_id, rate_card_id, to_day, year_index, zone_id, dry_run` (camel aliases appended in
  `validationInputSchema`). Calculator keys documented in the description
  (`baseAcres`/`paymentRateCentsPerAcre`/`enrolled`) are absent.

## Validation checks (source-verified; pure functions, not a dispatcher probe)

`validateToolArgs` results:

| Tool | Args | Result |
|---|---|---|
| `get_fsa_payment` | `{programId:'arc_plc', crop:'corn'}` | rejected (`must NOT have additional properties`) |
| `get_fsa_payment` | `{program_id:'arc_plc', crop_id:'corn'}` | accepted |
| `get_fsa_payment` | `{baseAcres:100, paymentRateCentsPerAcre:50, enrolled:true}` | rejected (3× `must NOT have additional properties`) |
| `get_fsa_payment` | `{base_acres:100, payment_rate_cents_per_acre:50, enrolled:true}` | rejected |

## Not verified

- No fixed-seed dispatcher run: terminal gate, smuggled args, post-terminal reads and ledger postings
  were **not** executed through `invokeTool`. All statements about the dispatcher are source-derived.
- No runtime confirmation of the seed-1 insolvency day or of an actual terminal settlement.
- No replay/hash check was executed; determinism of the pure functions is inferred from their
  no-input/no-clocks shape.

## Resolved-item guard

The prompt's four previously resolved items stay resolved and were not re-reported: all four named
symbols exist; the asset-class liquidation order is documented behaviour; `get_insolvency_status` is
provider-visible and read-only. The only carried-forward open item is **FSA-01**, re-confirmed above at
the current symbols (`attempt.ts#terminalSettlementPosting`, `scoring.ts#terminalSettlementPayout`,
`registry/finance.ts#get_insolvency_status`).

## Anchor summary

- Anchor files/symbols checked: all present, all exported where expected.
- `lat.md` headings checked: 6/6 present.
- New findings this pass: FSA-01 (confirm), FSA-02, FSA-03, FSA-04, FSA-05.

