# Verification (V34)

## Fixed setup

- seed `42`, current ruleset, opening scenario `standard diversified farm`,
  horizon `365` days.
- Runtime: **not re-probed**.

## Verified (source-verified)

- Obligation, NAV, financial-report, credit, lender and profit-lever reads are
  registered and phase `*` (`src/farmbench/tools/registry/finance.ts:947,1078,1261`;
  `observability.ts:1409`; `observe.ts:634`; `profit-levers.ts:21`).
- `get_credit_status` gates caller overrides behind `whatIf` (V34-01 resolved,
  `finance.ts:1134-1165`).
- `project_cash_flow` is explicitly payables-only
  (`finance.ts:1018-1019,1061-1062`).
- `get_lender_status` what-if uses a different vocabulary and has no
  hand-written schema (`finance.ts:1266-1337`).
- Debt mutation/servicing symbols exist: `borrowOperatingLine` (`finance.ts:273`),
  `repayOperatingLine` (`:319`), `accrueInterest` (`:367`), `issueTermLoan`
  (`:413`), `serviceDueTermLoans` (`:596`), `syncDebt` (`:314`).
- Lender symbols exist: `LENDER_COVENANTS` (`lender.ts:76`), `COVENANT_THRESHOLDS`
  (`:90`), `checkLenderCovenants` (`:972`), `covenantRemedy` (`:540`),
  `borrowingBaseCents` (`:338`), `eligibleCollateralCents` (`:313`),
  `lienSaleGuard` (`:815`).

## Not verified

- No dispatcher call, no 365-day solvency run, no bankruptcy terminal, no second
  tight-window cycle. Economic viability unproven.
- Whether generated fallback schemas admit every `get_lender_status` what-if key
  (the fallback JSON was not machine-searchable under the no-bash constraint).

## Queries used

- `grep` for the stage-3 read/mutation tool names in `src/farmbench/tools`
- `grep` for finance/lender/credit exports
- direct reads of `finance.ts` tool blocks and `finance.ts` engine functions

## Evidence summary

Source-verified only. V34-01 re-derived resolved; V34-02 and V34-03 re-derived
as open Medium; two additional Low findings derived from source.

## Enhancement pass

Re-verified against current source (read/grep only; no dispatcher probe, no
runtime, no `lat` CLI):

- V34-01: `get_credit_status` gates caller overrides behind `whatIf` and echoes
  them in `ignoredArgs` otherwise (`src/farmbench/tools/registry/finance.ts:1134-1168`).
  Confirmed resolved.
- M2: `project_cash_flow` computes `projectedBalanceCents = cashCents −
  obligations.totalCents` and returns `receivablesModeled: false`
  (`finance.ts:1053-1069`). Confirmed.
- M1: `get_lender_status` has no hand-written `inputSchema`
  (`finance.ts:1261-1266`); its what-if branch also reads `day` and
  `openBreaches` (`:1315,1321-1324`). Corrected scope.
- L1: the non-what-if echo is only `CREDIT_RATE_TENOR_ARG_KEYS` minus
  `baseRateBps` (`:1274-1276`), returned as `ignoredArgs` (`:1493`).
  Confirmed; `baseRateBps` is never echoed.
- L2: `decision` uses the hypothetical `product`/`rating` (`:1182-1187`) while
  top-level `rateBps` uses the authoritative pair (`:1213-1217`). Confirmed.
- NEW-01: what-if `covenantBreached` uses
  `covenantBreached(debtCents, ebitdaCents ?? 0, maxRatio ?? 8)` (`:1310-1314`)
  instead of the recorded `covenantResults` (`lender.ts:469`); with `ebitda` 0
  the check collapses to `debt > 0` (`lender.ts:443`).

Could not verify: whether the generated fallback schema
(`src/farmbench/tools/input-schema-fallbacks.json`, one minified line) admits
every what-if key (`tierCapCents`, `guaranteedAmountCents`, `baseRateBps`).

Queries used in this pass: `grep` for `get_credit_status|get_lender_status|
project_cash_flow` under `src/farmbench/tools/registry`; `grep` for
`covenantInputsFromState|covenantBreached`; `grep` for `fallbackArgKeysFor`,
`VALIDATION_ARG_KEYS`, `ALL_TOOL_ARG_KEYS`; reads of `registry/finance.ts:940-1569`,
`engine/finance.ts:260-720`, `engine/lender.ts:420-499,920-961`,
`tools/registry.ts:120-273,420-441,560-640` and
`tools/input-schema-fallbacks.ts:120-199,600-790,960-992`.

Evidence classes: source-verified only. No committed artifact or runtime
evidence was used; economic viability remains unproved.
