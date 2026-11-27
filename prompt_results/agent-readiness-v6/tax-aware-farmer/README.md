# Tax-aware farmer — agentic readiness audit (v6)

## Overall verdict

**Partially functional.** Tax readouts and filings are state-derived and now enforce a day-300 window, once-per-year guard and unsupported-deduction assessment; land-sale gains post to a `capital_gains` account. But no public purchase path records tax basis, so expensing/depreciation elections have a zero input in a real run, and no tax-efficiency band is published. No runtime success is claimed; this is a source-only snapshot.

- **Technical support:** Partial. `file_tax_return`, `pay_estimated_tax`, `get_tax_status`/`get_tax_forms` and Night tax passes have live handlers and callers, but the basis producer seam is unwired.
- **Economic viability:** Not demonstrated. The committed reference leaves seed 1 unprofitable and no tax-efficiency counterfactual exists.

## Scope

`prompts/51-tax-aware-farmer.md` §3 stages 1–7: orientation, elections, capital timing, filings, property tax/gains, year-end, profit. Fixed seed (`--seed 1`), `standard` ruleset, opening finance state, 365-day horizon.

## Method and evidence labels

- Read the prompt in full, all non-test `lat.md/*.md`, root `README.md` and `CHANGELOG.md`, then current `src/`. Prior `agent-readiness-v3/v4` folders were consulted only after current-source analysis and as leads.
- Evidence labels: **source-verified**, **committed-artifact**, **historical**. Nothing is labelled runtime-probed.
- No `bun test`, check chain, CLI command, script, runtime probe or live provider was run. No source, test, catalog, config or `lat.md/` file was modified.

## Severity counts

| Critical | High | Medium | Low |
|---:|---:|---:|---:|
| 0 | 2 | 3 | 0 |

## Stage documents

| Stage | Verdict | Document |
|---|---|---|
| 1 Orientation | Fully functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Elections | Partially functional | [stage-2-elections.md](stage-2-elections.md) |
| 3 Capital timing | Partially functional | [stage-3-capital-timing.md](stage-3-capital-timing.md) |
| 4 Filings | Partially functional | [stage-4-filings.md](stage-4-filings.md) |
| 5 Property tax and gains | Partially functional | [stage-5-property-tax-and-gains.md](stage-5-property-tax-and-gains.md) |
| 6 Year-end | Partially functional | [stage-6-year-end.md](stage-6-year-end.md) |
| 7 Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

1. TAX-01 — `taxBasisKey` has no production caller; recorded basis is zero, so elections lack a real input.
2. TAX-02 — Night tax audit still checks gross income only, not deductions/basis.
3. TAX-03 — `closePeriod`/`trialBalanceCents` unwired and no close/balance-sheet tool.
4. TAX-04 — machinery/structure disposals lack capital-gain treatment.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
