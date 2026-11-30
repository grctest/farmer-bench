# Findings and fixes — dairy-cull-replacement-farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/farmbench` using this prompt's post-remediation implementation notes. Labels: **source-verified** (current-source trace), **committed-artifact** (dated reference only), **historical** (prior-audit leads), **runtime-probed: none**. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config or `lat.md/` file was modified.

**Frame:** seed 1 (recorded, not probed) · ruleset `standard` · canonical/base opening · 365-day horizon. Findings are severity-ranked; each carries an exact file/symbol fix plus a proposed positive and negative regression.

## Still open in current source

### DC-01

**Severity:** High · **Stage:** 3,7

**Finding (source-verified; re-confirmed against current source).** `buyLivestock` accepts caller `lactating:true` and `lactationDay` (bounded 0..305) into `purchaseLactationDay`, while price stays at fixed catalog `purchase_price_cents_per_head ?? 10000` — a productive mid-lactation milker can be bought at open-heifer price

**Current symbol.** `tools/livestock/registry-livestock-sales.ts:1563-1576`; `engine/dairy-operations.ts#purchaseLactationDay:214` (source-verified)

**Fix (exact symbol).** Price lactation state from a catalog-derived curve, or refuse caller lactation day and derive from purchase age/breeding

**Positive regression (proposed).** A day-100 lactating purchase costs more than an open replacement at equal head

**Negative regression (proposed).** An open purchase still starts at lactation day 0 with the catalog price

### DC-02

**Severity:** Low · **Stage:** 1,6,7

**Finding (source-verified; re-confirmed against current source).** `replacementRate`/`replacementTargetForHerd` are projected in read tools but remain advisory — no buy/cull decision or alert consumes them

**Current symbol.** `engine/livestock-genetics.ts#replacementRate:361`, `#replacementTargetForHerd:611`; callers `tools/livestock/registry-livestock-depth.ts:719`, `tools/registry/foundation.ts:324` (source-verified)

**Fix (exact symbol).** Wire the target into `buyLivestock` availability/advice or `SalesCullObservation` with an enabling tool, or label explicitly advisory

**Positive regression (proposed).** A herd below target raises a named replacement alert

**Negative regression (proposed).** A herd at/above target raises no replacement pressure

### DC-03

**Severity:** Low · **Stage:** 7

**Finding (source-verified; re-confirmed against current source).** No disciplined-vs-overholding-vs-overpaying counterfactual; committed lens 45 exists but is dated evidence

**Current symbol.** `docs/reference/scripted-year-baseline.json#lensCounterfactuals` (lens `45-cull-cow-sale-farmer`, seed 3, metric nav) (committed-artifact)

**Fix (exact symbol).** Publish a fixed-seed turnover lens with a reviewed floor

**Positive regression (proposed).** Disciplined turnover shows a positive productive-head/NAV delta

**Negative regression (proposed).** Overpaying/overholding shows empty-stall and fee losses

Severity tally (open): High 1, Low 2.

## Resolved since the prior audit

These previously-open findings no longer reproduce at current source. Each is closed by the exact current symbol named; they are carried for continuity only and are **not** open findings.


Carried from the prior audit (still confirmed closed):
- Prior DC-02 "no live caller outside their own module": **resolved** — `replacementTargetForHerd` is imported and called in `registry-livestock-depth.ts:719` (get_genetics replacement block) and `foundation.ts:324` (get_herd_status replacement block) (source-verified). The residual "advisory only" concern is downgraded to Low (DC-02).

## Current implementation context (post-remediation)

New/relevant symbols: `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`, `src/farmbench/engine/livestock-welfare.ts#WELFARE_MINIMUM_STANDARD`.
Changed files: `src/farmbench/engine/dairy-operations.ts`, `src/farmbench/engine/livestock-welfare.ts`, `src/farmbench/engine/livestock-sale-gate.ts`, `src/farmbench/tools/livestock/registry-livestock-depth.ts`.

## Evidence limits

All statuses are source-verified; runtime behavior was not re-probed. Committed reference artifacts are dated evidence, not proof of today's dispatcher behavior. Source-derived arithmetic can establish an impossibility but cannot prove a dispatcher path succeeds; persona profitability is not claimed without a fixed-seed persona run.

---

_Historical prior-audit text retained below for continuity; the renewed status above is authoritative._

# Findings and fixes — dairy-cull and replacement farmer (current-source re-audit)

Source-only snapshot dated 2026-11-29, re-derived from current `src/` (HEAD `b170effb`). No test, probe, CLI or provider was run. Every prior claim was re-checked against current source.

## Still open

| ID | Severity | Stage | Grounded finding | Current source (exact symbol) | Proposed fix | Positive regression | Negative regression |
|---|---|---|---|---|---|---|---|
| DC-01 | High | 3,7 | `buyLivestock` accepts caller `lactating:true` and `lactationDay` (bounded 0..305) into `purchaseLactationDay`, while price stays at fixed catalog `purchase_price_cents_per_head ?? 10000` — a productive mid-lactation milker can be bought at open-heifer price | `tools/livestock/registry-livestock-sales.ts:1563-1576`; `engine/dairy-operations.ts#purchaseLactationDay:214` (source-verified) | Price lactation state from a catalog-derived curve, or refuse caller lactation day and derive from purchase age/breeding | A day-100 lactating purchase costs more than an open replacement at equal head | An open purchase still starts at lactation day 0 with the catalog price |
| DC-02 | Low | 1,6,7 | `replacementRate`/`replacementTargetForHerd` are projected in read tools but remain advisory — no buy/cull decision or alert consumes them | `engine/livestock-genetics.ts#replacementRate:361`, `#replacementTargetForHerd:611`; callers `tools/livestock/registry-livestock-depth.ts:719`, `tools/registry/foundation.ts:324` (source-verified) | Wire the target into `buyLivestock` availability/advice or `SalesCullObservation` with an enabling tool, or label explicitly advisory | A herd below target raises a named replacement alert | A herd at/above target raises no replacement pressure |
| DC-03 | Low | 7 | No disciplined-vs-overholding-vs-overpaying counterfactual; committed lens 45 exists but is dated evidence | `docs/reference/scripted-year-baseline.json#lensCounterfactuals` (lens `45-cull-cow-sale-farmer`, seed 3, metric nav) (committed-artifact) | Publish a fixed-seed turnover lens with a reviewed floor | Disciplined turnover shows a positive productive-head/NAV delta | Overpaying/overholding shows empty-stall and fee losses |

Severity tally: High 1, Low 2 (Critical 0, Medium 0).

## Now fixed / resolved in current source (historical)

- Prior DC-02 "no live caller outside their own module": **resolved** — `replacementTargetForHerd` is imported and called in `registry-livestock-depth.ts:719` (get_genetics replacement block) and `foundation.ts:324` (get_herd_status replacement block) (source-verified). The residual "advisory only" concern is downgraded to Low (DC-02).
