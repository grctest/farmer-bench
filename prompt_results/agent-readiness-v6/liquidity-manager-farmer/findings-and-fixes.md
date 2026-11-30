# Findings and fixes — liquidity-manager farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/` using this prompt's post-remediation implementation notes. Labels: **source-verified** (current-source trace), **committed-artifact** (dated reference only), **runtime-probed: none**, **historical** (prior-audit leads). No live model provider, dispatcher probe, `bun test`, or full suite was run.

**Frame:** seed 1 (not probed) · rulesetId `standard` · default/base opening (not probed) · 365 days (1460 ticks). Findings are severity-ranked; each carries an exact file/symbol fix plus a proposed positive and negative regression.

## Still open in current source

### V34-02 — Medium — `get_lender_status` what-if shape parity

**Finding (source-verified).** Under `whatIf:true`, `get_lender_status` accepts caller `receivablesCents`, `inventoryCents`, `haircutPct`, `debtCents`, `ebitdaCents`, `maxRatio`, `day`, `filedDocuments`, `openBreaches`, `rating`, `guaranteePct` (and `tierCapCents`, `guaranteedAmountCents`, `baseRateBps`, which the closed schema rejects), then recomputes `borrowingBaseCents`, `covenantBreached`, `reviewWindowOpen`, standing band, `lineLimit` and extras (`:1096-1129`). The response object has the same fields as the recorded readout with only `whatIf` set (`:1174+`), so an agent can misread a hypothetical as live capacity. `receivablesCents`/`inventoryCents`/`haircutPct`/`debtCents`/`ebitdaCents`/`maxRatio`/`filedDocuments`/`openBreaches` are in `ALL_TOOL_ARG_KEYS` (`input-schema-fallbacks.ts:584-592`) and therefore admitted by the closed validation schema.

**Fix.** Emit `basis:'hypothetical'` and split `recorded` vs `whatIf` sub-objects, mirroring `request_credit`'s `ignoredArgs` convention.

**Positive regression scenario (proposed).** With no what-if fields the response equals state-derived lender status.

**Negative regression scenario (proposed).** A what-if call with `openBreaches:0` must not clear a recorded covenant breach in state.

### V34-03 — Low — Payables-only projection

**Finding (source-verified).** `project_cash_flow` (`finance.ts:873-924`) computes `state.finance.cashCents - upcomingObligationItems(state, requested).totalCents` and returns `basis: CASH_FLOW_PROJECTION_BASIS`, `receivablesModeled:false`, obligations, cash on hand, shortfall and a historical ledger report. Its description explicitly states payables-only basis and that receivables/scheduled income are not modeled. Disclosure is strong; residual is the tool name only.

**Fix.** Rename the response field `projectedPayablesBalanceCents` (keep an alias) and put `receivablesModeled:false` first.

**Positive regression scenario (proposed).** With zero obligations the projection equals cash on hand.

**Negative regression scenario (proposed).** The response always carries `receivablesModeled:false` and cannot be read as an income forecast.

## Resolved since the prior audit

These previously-open findings no longer reproduce at current source. Each is closed by the exact current symbol named; they are carried for continuity only and are **not** open findings.

- **V34-01 — get_credit_status caller overrides — resolved (source-verified).** Closed by: tools/registry/finance.ts#get_credit_status (caller rating/product/amount/document keys confined to whatIf; otherwise echoed in ignoredArgs).

## Verified working (no finding; source-verified)

Current relevant symbols re-opened in `src/`: `src/farmbench/engine/credit.ts#emergencyMicroDistressReason`, `src/farmbench/engine/credit.ts#lenderStandingTermFactor`, `src/farmbench/engine/lender.ts#warehouseReceiptKey`. Changed files: `src/farmbench/engine/credit.ts`, `src/farmbench/engine/lender.ts`, `src/farmbench/engine/finance-system.ts`, `src/farmbench/tools/registry/finance-credit.ts`. Each was confirmed present at its current owner; where a symbol only partially closes a gap, that is recorded on the still-open finding instead of as a closure.

## Evidence limits

All statuses are source-verified; runtime behavior was not re-probed. Committed reference artifacts are dated evidence, not proof of today's dispatcher behavior. Source-derived arithmetic can establish an impossibility but cannot prove a dispatcher path succeeds; persona profitability is not claimed without a fixed-seed persona run.
