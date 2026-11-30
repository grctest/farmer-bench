# Findings and fixes — tax-aware farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/` using this prompt's post-remediation implementation notes. Labels: **source-verified** (current-source trace), **committed-artifact** (dated reference only), **runtime-probed: none**, **historical** (prior-audit leads). No live model provider, dispatcher probe, `bun test`, or full suite was run.

**Frame:** seed 1 (not probed) · rulesetId `standard` · default/base opening (not probed) · 365 days (1460 ticks). Findings are severity-ranked; each carries an exact file/symbol fix plus a proposed positive and negative regression.

## Still open in current source

### TAX-01 — High — No public election mutation: caller `expensingLimitCents`/`assetCostCents`/deduction aliases are validated then echoed as ignored; the election …

**Finding (source-verified).** No public election mutation: caller `expensingLimitCents`/`assetCostCents`/deduction aliases are validated then echoed as ignored; the election derives from recorded basis. Applies to stage(s) 2.

**Fix.** Either add a bounded public election tool (asset class and expense-vs-depreciate choice validated against real basis) or document the what-if keys as pure validation and stop advertising election control.

**Positive regression scenario (proposed).** An agent chooses §179 expensing for one purchase and MACRS for another; tax due changes within published caps.

**Negative regression scenario (proposed).** All what-if inputs are ignored and tax due is identical for any election (current behavior).

### TAX-02 — Medium — `taxAuditNight` flags only `filed

**Finding (source-verified).** `taxAuditNight` flags only `filed.incomeCents < measuredCents * 0.7`, ignoring deductions and basis even though `file_tax_return` assesses unsupported deductions. Applies to stage(s) 4.

**Fix.** Recompute the supported-deduction ceiling at Night from `taxElectionState` and assess back tax when filed deductions exceed it, with a once-per-year marker.

**Positive regression scenario (proposed).** An inflated deduction on an otherwise honest return triggers a Night penalty.

**Negative regression scenario (proposed).** Only underreported income triggers an audit; inflated deductions pass (current behavior).

## Resolved since the prior audit

These previously-open findings no longer reproduce at current source. Each is closed by the exact current symbol named; they are carried for continuity only and are **not** open findings.

- **TAX-05 — no tax lane (High) — resolved (source-verified).** Closed by: validity/persona-lanes.ts:41,91 declares v6-tax-aware-farmer; spread at runner/lifecycle-drivers-environmental.ts:1746.
- **TAX-03 — statement tools — resolved (source-verified).** Closed by: tools/registry/finance-tax.ts:308,366,385 register close_period/get_balance_sheet/get_cash_flow_statement.
- **TAX-04 — disposal gains — resolved (source-verified).** Closed by: engine/tax.ts#applyPendingAssetSaleGains + landSaleGainCents/postLandSaleGain.
- **basis recording — resolved (source-verified).** Closed by: engine/tax.ts#recordPurchaseBasis + #postTaxDepreciationNight from buyMachine.

## Verified working (no finding; source-verified)

Current relevant symbols re-opened in `src/`: `src/farmbench/engine/tax.ts#applyTaxElection`, `src/farmbench/engine/tax.ts#TAX_ELECTION_PREFIX`, `src/farmbench/engine/tax.ts#recordedTaxElectionAssetClass`. Changed files: `src/farmbench/engine/tax.ts`, `src/farmbench/engine/finance/tax-audit-night.ts`, `src/farmbench/engine/finance-system.ts`, `src/farmbench/tools/registry/finance-tax.ts`. Each was confirmed present at its current owner; where a symbol only partially closes a gap, that is recorded on the still-open finding instead of as a closure.

## Evidence limits

All statuses are source-verified; runtime behavior was not re-probed. Committed reference artifacts are dated evidence, not proof of today's dispatcher behavior. Source-derived arithmetic can establish an impossibility but cannot prove a dispatcher path succeeds; persona profitability is not claimed without a fixed-seed persona run.
