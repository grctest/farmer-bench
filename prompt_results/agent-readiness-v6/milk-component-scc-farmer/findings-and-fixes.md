# Findings and fixes — milk-component-scc-farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/farmbench` using this prompt's post-remediation implementation notes. Labels: **source-verified** (current-source trace), **committed-artifact** (dated reference only), **historical** (prior-audit leads), **runtime-probed: none**. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config or `lat.md/` file was modified.

**Frame:** seed 1 (recorded, not probed) · ruleset `standard` · canonical/base opening · 365-day horizon. Findings are severity-ranked; each carries an exact file/symbol fix plus a proposed positive and negative regression.

## Still open in current source

### MC-01

**Severity:** High · **Stage:** 5,6

**Finding (source-verified; re-confirmed against current source).** `sellLivestockProduct` passes `tankTempC: Math.min(milkTankTempC, TANK_TEMP_SAFE_MAX_C)` to `milkAndBlock`, making its `TEMPERATURE` block unreachable at sale; collect passes persisted/overridden temperature — advertised parity is false

**Current symbol.** `tools/livestock/registry-livestock-sales.ts:764-774`; `tools/livestock/registry-livestock.ts:1334-1353`; `engine/dairy-operations.ts#milkAndBlock:461` (source-verified)

**Fix (exact symbol).** Pass head-weighted `milkTankTempC` unclamped to `milkAndBlock`, then apply `tankDumpShare` once on the same value

**Positive regression (proposed).** A 9 °C tank is rejected with `TEMPERATURE` at both collect and sale

**Negative regression (proposed).** A 3 °C tank passes both with no dump share

### MC-03

**Severity:** Low · **Stage:** 1,4

**Finding (source-verified; re-confirmed against current source).** Mastitis diagnostic (>250), welfare SCC bands (200/400), sale rejection (400) and discount bands (200/400/1000) are spread across three modules with no single published table

**Current symbol.** `engine/herd-health-programme.ts#runHealthDiagnostic`; `engine/livestock-welfare.ts`; `engine/dairy-operations.ts#milkSccDiscountFactor:568` (source-verified)

**Fix (exact symbol).** Publish one `MILK_SCC_THRESHOLDS` constant imported by all consumers

**Positive regression (proposed).** All readouts agree on the same threshold set

**Negative regression (proposed).** Changing a threshold updates pricing and diagnosis together

### MC-04

**Severity:** Low · **Stage:** 7

**Finding (source-verified; re-confirmed against current source).** No persona-specific premium-vs-warm-vs-missed-milking counterfactual; committed lens 18 exists but is dated evidence

**Current symbol.** `docs/reference/scripted-year-baseline.json#lensCounterfactuals` (lens `18-milk-components-scc-farmer`, seed 3, metric cash, delta 55910) (committed-artifact)

**Fix (exact symbol).** Publish a fixed-seed milk-quality lens with a reviewed floor

**Positive regression (proposed).** Premium strategy shows a positive realized-price/NAV delta

**Negative regression (proposed).** Warm/withdrawn strategy shows dump/rejection losses

Severity tally (open): High 1, Low 2.

## Resolved since the prior audit

These previously-open findings no longer reproduce at current source. Each is closed by the exact current symbol named; they are carried for continuity only and are **not** open findings.


Carried from the prior audit (still confirmed closed):
- Prior MC-02 "`milkComponentPricing.skillFactor` has no live caller; worker skill never reaches realized price": **resolved** — collection passes `skillFactor: workerSkillFactor(state, boundMilker)` into `milkComponentPricing` (`tools/livestock/registry-livestock.ts:1405`); the factor is clamped 0.5..1.25 in `engine/dairy-operations.ts:755-757` (source-verified).

## Current implementation context (post-remediation)

New/relevant symbols: `src/farmbench/engine/dairy-operations.ts#headWeightedTankTempC`, `src/farmbench/engine/dairy-operations.ts#milkSccDiscountFactor`.
Changed files: `src/farmbench/engine/dairy-operations.ts`, `src/farmbench/engine/herd-health-programme.ts`, `src/farmbench/engine/livestock-welfare.ts`, `src/farmbench/tools/livestock/registry-livestock.ts`.

## Evidence limits

All statuses are source-verified; runtime behavior was not re-probed. Committed reference artifacts are dated evidence, not proof of today's dispatcher behavior. Source-derived arithmetic can establish an impossibility but cannot prove a dispatcher path succeeds; persona profitability is not claimed without a fixed-seed persona run.

---

_Historical prior-audit text retained below for continuity; the renewed status above is authoritative._

# Findings and fixes — milk-component and SCC farmer (current-source re-audit)

Source-only snapshot dated 2026-11-29, re-derived from current `src/` (HEAD `b170effb`). No test, probe, CLI or provider was run. Every prior claim was re-checked against current source.

## Still open

| ID | Severity | Stage | Grounded finding | Current source (exact symbol) | Proposed fix | Positive regression | Negative regression |
|---|---|---|---|---|---|---|---|
| MC-01 | High | 5,6 | `sellLivestockProduct` passes `tankTempC: Math.min(milkTankTempC, TANK_TEMP_SAFE_MAX_C)` to `milkAndBlock`, making its `TEMPERATURE` block unreachable at sale; collect passes persisted/overridden temperature — advertised parity is false | `tools/livestock/registry-livestock-sales.ts:764-774`; `tools/livestock/registry-livestock.ts:1334-1353`; `engine/dairy-operations.ts#milkAndBlock:461` (source-verified) | Pass head-weighted `milkTankTempC` unclamped to `milkAndBlock`, then apply `tankDumpShare` once on the same value | A 9 °C tank is rejected with `TEMPERATURE` at both collect and sale | A 3 °C tank passes both with no dump share |
| MC-03 | Low | 1,4 | Mastitis diagnostic (>250), welfare SCC bands (200/400), sale rejection (400) and discount bands (200/400/1000) are spread across three modules with no single published table | `engine/herd-health-programme.ts#runHealthDiagnostic`; `engine/livestock-welfare.ts`; `engine/dairy-operations.ts#milkSccDiscountFactor:568` (source-verified) | Publish one `MILK_SCC_THRESHOLDS` constant imported by all consumers | All readouts agree on the same threshold set | Changing a threshold updates pricing and diagnosis together |
| MC-04 | Low | 7 | No persona-specific premium-vs-warm-vs-missed-milking counterfactual; committed lens 18 exists but is dated evidence | `docs/reference/scripted-year-baseline.json#lensCounterfactuals` (lens `18-milk-components-scc-farmer`, seed 3, metric cash, delta 55910) (committed-artifact) | Publish a fixed-seed milk-quality lens with a reviewed floor | Premium strategy shows a positive realized-price/NAV delta | Warm/withdrawn strategy shows dump/rejection losses |

Severity tally: High 1, Low 2 (Critical 0, Medium 0).

## Now fixed / resolved in current source (historical)

- Prior MC-02 "`milkComponentPricing.skillFactor` has no live caller; worker skill never reaches realized price": **resolved** — collection passes `skillFactor: workerSkillFactor(state, boundMilker)` into `milkComponentPricing` (`tools/livestock/registry-livestock.ts:1405`); the factor is clamped 0.5..1.25 in `engine/dairy-operations.ts:755-757` (source-verified).
