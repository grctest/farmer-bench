# tax-aware farmer — agent readiness v6

**Re-run metadata:** Re-audited 2026-11-28 against current source at commit `b22a8a34` (2026-11-28 01:32 UTC) after commits `d65e9624` and `b22a8a34`. The prior v6 folder was committed at `265dcc16`; all deliverables here were fully rewritten. Prior audit text is retained only as **historical** leads.

## Overall verdict: Partially functional

Technical support: Tax reads, basis recording, filing, estimated payments, Night audit/property-tax/lifecycle passes and year-end statement tools are exposed and wired. The advertised election edge has no public mutation: caller election keys are validated and echoed as ignored, and Night audit ignores inflated deductions.

Economic viability: Not verifiable from source alone. No tax-efficiency counterfactual lane exists; election inputs cannot change tax due today. Neither seed 1 nor the generic reference establishes persona profitability.

## Persona parameters and evidence policy

Recorded persona parameters (not probed): fixed seed example `--seed 1`, ruleset `standard` (`realism_v1` differences noted separately), default opening scenario, 365-day horizon / 1,460 ticks.

Evidence classes: **source-verified** (current `src/` reads), **committed-artifact** (dated `lat.md/`, `README.md`, `CHANGELOG.md`, reference baseline), **historical** (prior audit text kept only as leads). No **runtime-probed** evidence: no dispatcher probe, `bun test`, check chain, script, CLI or live model provider was run. Source-derived arithmetic can establish an impossibility; it cannot establish dispatcher success.

## Scope

§179 expensing, bonus depreciation, MACRS schedules, prepaid caps, estimated payments, property tax and filings. Out of scope: daily cash positioning, production depth and marketing (prompt section 5).

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 2 |
| Medium | 1 |
| Low | 0 |

## Stage documents

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | Fully functional by source | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Elections | Partially functional | [stage-2-elections.md](stage-2-elections.md) |
| 3 | Capital timing | Fully functional by source | [stage-3-capital-timing.md](stage-3-capital-timing.md) |
| 4 | Filings | Partially functional | [stage-4-filings.md](stage-4-filings.md) |
| 5 | Property tax and gains | Fully functional by source | [stage-5-property-tax-gains.md](stage-5-property-tax-gains.md) |
| 6 | Year-end | Fully functional by source | [stage-6-year-end.md](stage-6-year-end.md) |
| 7 | Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

1. **TAX-01 (High):** no public election mutation — `file_tax_return` and `get_tax_forms` accept `expensingLimitCents`/`assetCostCents`/deduction aliases only to validate and echo them as ignored; `validateTaxElection` derives the election from recorded basis (`src/farmbench/engine/tax.ts:153-208`).
2. **TAX-05 (High, design):** no tax-efficiency counterfactual lane; no tax id in `V6_PERSONA_LENSES` (`src/farmbench/runner/lifecycle-drivers-environmental.ts:1589`) and the committed reference leaves seed 1 unprofitable.
3. **TAX-02 (Medium):** `taxAuditNight` (`src/farmbench/engine/finance/tax-audit-night.ts:55-60`) flags only `filed.incomeCents < measuredCents * 0.7`, ignoring deductions and basis even though `file_tax_return` assesses unsupported deductions.

## Now-fixed / re-verified items

- **TAX-03 — FIXED (re-verified, source-verified).** `close_period`, `get_balance_sheet`, `get_cash_flow_statement` are registered at `src/farmbench/tools/registry/finance-tax.ts:308,365,384` with engine callers in `ledger.ts`/`financial-report.ts`.
- **TAX-04 — FIXED (re-verified, source-verified).** `applyPendingAssetSaleGains` (`src/farmbench/engine/tax.ts:912`) posts machine/structure disposal gains with basis and once-per-year markers; `landSaleGainCents`/`postLandSaleGain` cover land.
- **Basis recording — FIXED (re-verified, source-verified).** `buyMachine` → `recordPurchaseBasis` (`equipment-acquisition.ts:65`, caller `tools/registry/machinery.ts:1302`) and `postTaxDepreciationNight` live in `financial-lifecycle.ts:393-394`; a rejected purchase leaves no basis residue.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
