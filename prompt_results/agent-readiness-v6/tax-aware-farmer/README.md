# Prompt: The tax-aware farmer — audit report

Static, source-first audit of the tax-planner path in FarmBench, re-derived from the
current tree on **2026-12-29** (workspace `/workspace/farmer-bench`, HEAD `412ab859d`).
Prompt: `prompts/scenario-prompts/51-tax-aware-farmer.md`.

## Overall verdict

**Fully functional (technical support implemented and verified); economic viability not
re-probed.**

- **Technical support — implemented and verified.** All eleven findings
  (TAX-AF-01..TAX-AF-11) were fixed at the root cause and covered by targeted regression
  tests. Section 179 is now scoped to the acquisition crop year; the provider schema
  exposes the `get_tax_forms`/`get_tax_status`/`set_tax_election` what-if and election
  inputs; per-asset expense-versus-depreciate and elected cost/limit controls persist;
  machine and structure disposals reach the capital-gain path; accountant consultations
  no longer forge filing markers; the underpayment penalty is scheduled from quarterly
  due dates and the claimed deduction is stored separately for the audit; tax notices
  carry enabling tools; `get_balance_sheet` echoes ignored args; the qualified-farmer
  test uses a real total-income denominator; structure builds record basis; and the
  prepaid-input deduction is tied to actual crop-year `prepaid_expenses` spend.
  See `findings-and-fixes.md` "Implementation status".
- **Economic result — not re-probed.** Targeted, fixed-seed regression tests exercise
  each corrected mechanism, but no 365-day fixed-seed public-dispatcher profitability
  probe was run, so no persona profitability claim is made.

### Pre-remediation audit verdict (2026-12-29 snapshot — superseded)

**Partially functional.**

- **Technical support — partial.** Orientation readouts, prepayments, a guarded
  year-end filing, property-tax accrual/installments, parcel basis and capital-gain
  reclassification, `close_period`/balance-sheet/cash-flow tools, and the Night order
  are live and source-verified. Two advertised edges are broken or absent: the
  provider-visible schema does not admit the `get_tax_forms` what-if inputs or
  `get_tax_status.rateBps`, and equipment/structure disposals never reach capital-gain
  treatment because no basis is recorded under the id embedded in the sale memo.
  Section 179 is recomputed from *cumulative* recorded basis every crop year, so the
  same purchase is expensed again each year; the per-crop-year election also does not
  change expense-vs-depreciate or asset cost.
- **Economic result — not established.** No fixed-seed 365-day dispatcher probe was
  authorized or executed, so no persona profitability claim is made. Source arithmetic
  shows taxable income can be driven to zero for realistic spend (50 %-of-income
  "prepaid input" deduction plus §179 up to $1.22 M), so the tax edge is real but
  cannot be called a verified season outcome.

## Run parameters recorded before evidence collection

| Parameter | Value | Basis |
|---|---|---|
| Fixed seed | `farmbench` (default opening seed); operator example `--seed 1` | source-verified (`scenario.ts:295`, `OPENING_SEED`) |
| Ruleset id | `realism_v1` | source-verified (`run-config.ts`) |
| Opening scenario | default opening farm, **all domains active** (no domain allow-list in the default run config) | source-verified |
| Horizon | 365 days, 4 phases per day (M/A/E/N), crop year index 0 | source-verified (`calendar.ts`, `TICKS_PER_CROP_YEAR`) |
| Runtime probe | **not re-probed** (operator authorization not given) | — |

## Evidence classes used

- **source-verified** — read in the current source at HEAD `412ab859d` (including
  registry introspection run today via `bun run` against the compiled registry; no
  simulation tick was executed).
- **committed-artifact** — dated artifact already in the repo (none relied on as proof).
- **runtime-probed** — targeted unit/regression tests executed on 2026-12-31 (see
  `verification.md` §6).
- **historical** — prior report text / prompt remediation notes.

## Findings at a glance (pre-remediation snapshot)

| ID | Severity | One-line | Stage |
|---|---|---|---|
| TAX-AF-01 | High | §179 deduction is recomputed from cumulative basis every crop year (no consumption) | 2, 4, 7 |
| TAX-AF-02 | High | Provider schema omits `get_tax_forms` what-if args (`assetClass`, `rateBps`, `assetCostCents`, `expensingLimitCents`) and `get_tax_status.rateBps` | 1, 2 |
| TAX-AF-03 | High | `set_tax_election` gives no expense-vs-depreciate or cost choice; election changes only MACRS life on above-cap basis | 2 |
| TAX-AF-04 | High | Machine and structure sales never get capital-gain treatment (memo id ≠ basis id; structures record no basis) | 3, 5 |
| TAX-AF-05 | High | Accountant consultation writes `tax_filed:`/`tax_election:` application markers, blocking real filing and triggering a Night underpayment penalty | 4, 6 |
| TAX-AF-06 | Medium | `taxAuditNight` unsupported-deduction branch unreachable via `file_tax_return` (marker already clamped), and always compares against the filing-day snapshot | 4 |
| TAX-AF-07 | Medium | Tax notices carry no enabling tool (`property-tax`, `tax_audit`, `tax_extension`); `get_tax_status` description is one line | 1, 4, 5 |
| TAX-AF-08 | Low | `close_period` is not gated to year end; `get_balance_sheet` silently drops args | 6 |
| TAX-AF-09 | Low | `isQualifiedFarmer(income, income)` is degenerate (always true when income > 0) | 2 |
| TAX-AF-10 | Low | Non-§179 `tax_basis:` for structures is dead code (`Structure purchase ` memo never emitted) | 3 |
| TAX-AF-11 | Medium | "Prepaid-input cap" is 50 % of income and never reads actual `prepaid_expenses` | 1, 3 |

## Post-remediation finding status

| ID | Status | Regression evidence |
|---|---|---|
| TAX-AF-01 | Implemented and verified | `tax-aware-farmer-v6.test.ts` year-scope test |
| TAX-AF-02 | Implemented and verified | `tax-aware-farmer-v6.test.ts` schema-parity + rate what-if tests |
| TAX-AF-03 | Implemented and verified | `tax-aware-farmer-v6.test.ts` per-asset method tests |
| TAX-AF-04 | Implemented and verified | `tax-aware-farmer-v6.test.ts` machine disposal tests |
| TAX-AF-05 | Implemented and verified | `tax-aware-farmer-v6.test.ts` + `contractors-accountant.test.ts` ACC-01/ACC-02 |
| TAX-AF-06 | Implemented and verified | `tax-aware-farmer-v6.test.ts` quarterly scheduling + marker tests |
| TAX-AF-07 | Implemented and verified | `tax-aware-farmer-v6.test.ts` notice enabling-tool test |
| TAX-AF-08 | Implemented and verified | `tax-aware-farmer-v6.test.ts` close/get_balance_sheet test |
| TAX-AF-09 | Implemented and verified | `tax-aware-farmer-v6.test.ts` qualified-farmer test |
| TAX-AF-10 | Implemented and verified | `tax-aware-farmer-v6.test.ts` structure-basis test |
| TAX-AF-11 | Implemented and verified | `tax-aware-farmer-v6.test.ts` prepaid-spend tests |

Full detail, fixes and regression scenarios: [findings-and-fixes.md](findings-and-fixes.md).

## Report contents

- [stage-1-orientation.md](stage-1-orientation.md) — readouts and observation parity
- [stage-2-elections.md](stage-2-elections.md) — elections, what-if inputs, election controls
- [stage-3-capital-timing.md](stage-3-capital-timing.md) — purchases, disposals, basis
- [stage-4-filings.md](stage-4-filings.md) — prepayments, filing window, audit, penalty
- [stage-5-property-tax-and-gains.md](stage-5-property-tax-and-gains.md) — property tax, parcels, gains
- [stage-6-year-end.md](stage-6-year-end.md) — period close, statements, year boundary
- [stage-7-profit.md](stage-7-profit.md) — reconciliation and second cycle
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, fixes, regressions
- [verification.md](verification.md) — anchor resolution, schema introspection, method

## Method notes

- Read only `lat.md/*.md` (excluding `lat.md/tests/**`, `lat.md/.cache/**`), root
  `README.md`, `CHANGELOG.md`, and the current `src/farmbench/**` implementation.
- Started from `TOOL_REGISTRY`, followed `availableToolsForState`, `validateToolArgs`,
  `normalizeToolArgKeys`, and `invokeTool`, then handler → engine mutation →
  scheduler/Night → observation → ledger/scoring → invariants.
- Registry introspection commands were run against the real module graph; no
  simulation tick, no `bun test`, no full check chain, and no model provider were used.
- Prior `agent-readiness*/` and `code-quality*` folders were not consulted for current
  status; the prompt's remediation notes were treated as historical only.
