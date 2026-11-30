# Findings and fixes — input-bulk-buyer-farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/farmbench` using this prompt's post-remediation implementation notes. Labels: **source-verified** (current-source trace), **committed-artifact** (dated reference only), **historical** (prior-audit leads), **runtime-probed: none**. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config or `lat.md/` file was modified.

**Frame:** seed 1 (recorded, not probed) · ruleset `standard` · canonical/base opening · 365-day horizon. Findings are severity-ranked; each carries an exact file/symbol fix plus a proposed positive and negative regression.

## Still open in current source

### IB-01

**Severity:** High · **Stage:** 1, 5, 7

**Finding (source-verified; re-confirmed against current source).** `catalogSystemOptions` returns before creating `supplyShocks` for every ruleset except `realism_v1` (`systems.ts:87-101`); standard runs never see fuel/fertilizer price shocks, strikes or rationing, so buy-low timing has nothing to time.

**Current symbol.** `systems.ts#catalogSystemOptions#createStandardSystems`; `supply-shocks.ts#createSupplyShockSystem`

**Fix (exact symbol).** Create the shock system in standard behind a reviewed run-config knob and initialize the seam at run creation.

**Positive regression (proposed).** A standard seeded run with shock exposure shows a raised fuel quote and rationed delivery.

**Negative regression (proposed).** A neutral standard run shows unchanged quotes and no rationing notice.

### IB-02

**Severity:** High · **Stage:** 6, 7

**Finding (source-verified; re-confirmed against current source).** No per-lot per-day inventory carrying cost exists in any Night finance pass; holding a full shed is free except for the terminal forced-liquidation haircut.

**Current symbol.** `finance-system.ts#createFinanceSystem` (no carry pass); `scoring.ts#FORCED_LIQUIDATION_HAIRCUTS`

**Fix (exact symbol).** Add a bounded per-lot-per-day carry charge as a hash-ordered Night pass with golden review.

**Positive regression (proposed).** Holding a full shed accrues a published daily carry debit.

**Negative regression (proposed).** No inventory produces zero carry entries and unchanged NAV.

### IB-03

**Severity:** Medium · **Stage:** 4

**Finding (source-verified; re-confirmed against current source).** `chemical_dealer` and `fuel_terminal` supplier policies publish empty `bulk_discounts` (manifest lines 84, 104); only `coop_standard` has tiers, so bulk chemical and terminal fuel buys earn no discount.

**Current symbol.** `catalog/data/products/manifest.json#supplier_policies`; `input-market.ts#bulkDiscountCents`

**Fix (exact symbol).** Add published bulk tiers to those supplier policies with catalog/regression review.

**Positive regression (proposed).** A 1,000-unit chemical order earns the published tier.

**Negative regression (proposed).** A below-threshold order earns no discount.

### IB-04

**Severity:** Medium · **Stage:** 2, 3, 4

**Finding (source-verified; re-confirmed against current source).** `MACRO_COUPLING_BETAS` includes an energy coefficient, but neither `placeInputOrder` (`input-market.ts:709-713`) nor `dieselQuoteCentsPerL` (`machinery.ts:1178-1182`) passes `energyMovePct`; the helper defaults it to 0 and the doc states the energy leg has no on-farm ticker.

**Current symbol.** `input-market.ts#MACRO_COUPLING_BETAS#macroAdjustedUnitPriceCents#placeInputOrder`; `machinery.ts#dieselQuoteCentsPerL`

**Fix (exact symbol).** Add a priced energy index and pass `energyMovePct` at both callers, or remove the dead betas and correct the doc.

**Positive regression (proposed).** An energy move changes diesel/fertilizer quotes by the published beta.

**Negative regression (proposed).** A zero energy move leaves the commodity-only quote unchanged.

### IB-05

**Severity:** Medium · **Stage:** 6

**Finding (source-verified; re-confirmed against current source).** `input_delivery` is absent from `PAYABLE_SCHEDULED_KINDS` (`contractor_booking`, `lease_payment`, `coop_capital_call` only), so prepaid bulk buys never appear in `get_upcoming_obligations`.

**Current symbol.** `finance/obligations-night.ts#PAYABLE_SCHEDULED_KINDS#upcomingObligationItems`

**Fix (exact symbol).** Add optional post-delivery terms to the payable wall or document that bulk inputs are always prepaid.

**Positive regression (proposed).** A term-ordered input appears with a due day.

**Negative regression (proposed).** A prepaid-only order shows no payable item.

### IB-06

**Severity:** Low · **Stage:** 7

**Finding (source-verified; re-confirmed against current source).** No bulk-vs-just-in-time purchase-timing counterfactual or profitability floor is published; `V6_PERSONA_LENS_IDS` includes only `v6-fuel-tier-bulk-discount-farmer` (tiering, not timing), and the reference baseline is dated with seed 1 unprofitable.

**Current symbol.** `runner/scenario-library.ts#runLensCounterfactual#V6_PERSONA_LENS_IDS`; `docs/reference/scripted-year-baseline.json` (committed-artifact)

**Fix (exact symbol).** Publish a paired timing lens on a profitable seed with a reviewed floor.

**Positive regression (proposed).** Bulk timing shows a positive delta.

**Negative regression (proposed).** Overbuying shows non-positive delta and fails closed.

Severity tally (open): High 2, Medium 3, Low 1.

## Resolved since the prior audit

These previously-open findings no longer reproduce at current source. Each is closed by the exact current symbol named; they are carried for continuity only and are **not** open findings.

- None confirmed in this renewal.

## Current implementation context (post-remediation)

New/relevant symbols: `src/farmbench/engine/finance-system.ts#INVENTORY_CARRY_RATE_PER_DAY`, `src/farmbench/engine/finance-system.ts#INVENTORY_CARRY_MAX_CENTS_PER_NIGHT`.
Changed files: `src/farmbench/engine/finance-system.ts`, `src/farmbench/engine/machinery.ts`, `src/farmbench/engine/systems.ts`, `src/farmbench/engine/finance/obligations-night.ts`.

## Evidence limits

All statuses are source-verified; runtime behavior was not re-probed. Committed reference artifacts are dated evidence, not proof of today's dispatcher behavior. Source-derived arithmetic can establish an impossibility but cannot prove a dispatcher path succeeds; persona profitability is not claimed without a fixed-seed persona run.

---

_Historical prior-audit text retained below for continuity; the renewed status above is authoritative._

# Findings and fixes — input bulk-buyer farmer

Current-source re-audit dated 2026-11-29. Fixes and regressions are proposed, not applied or executed. All gaps were re-verified against current source.

## Still open

| ID | Severity | Stage | Grounded finding (source-verified) | Current source / symbol | Proposed fix | Positive regression | Negative regression |
|---|---|---|---|---|---|---|---|
| IB-01 | High | 1, 5, 7 | `catalogSystemOptions` returns before creating `supplyShocks` for every ruleset except `realism_v1` (`systems.ts:87-101`); standard runs never see fuel/fertilizer price shocks, strikes or rationing, so buy-low timing has nothing to time. | `systems.ts#catalogSystemOptions#createStandardSystems`; `supply-shocks.ts#createSupplyShockSystem` | Create the shock system in standard behind a reviewed run-config knob and initialize the seam at run creation. | A standard seeded run with shock exposure shows a raised fuel quote and rationed delivery. | A neutral standard run shows unchanged quotes and no rationing notice. |
| IB-02 | High | 6, 7 | No per-lot per-day inventory carrying cost exists in any Night finance pass; holding a full shed is free except for the terminal forced-liquidation haircut. | `finance-system.ts#createFinanceSystem` (no carry pass); `scoring.ts#FORCED_LIQUIDATION_HAIRCUTS` | Add a bounded per-lot-per-day carry charge as a hash-ordered Night pass with golden review. | Holding a full shed accrues a published daily carry debit. | No inventory produces zero carry entries and unchanged NAV. |
| IB-03 | Medium | 4 | `chemical_dealer` and `fuel_terminal` supplier policies publish empty `bulk_discounts` (manifest lines 84, 104); only `coop_standard` has tiers, so bulk chemical and terminal fuel buys earn no discount. | `catalog/data/products/manifest.json#supplier_policies`; `input-market.ts#bulkDiscountCents` | Add published bulk tiers to those supplier policies with catalog/regression review. | A 1,000-unit chemical order earns the published tier. | A below-threshold order earns no discount. |
| IB-04 | Medium | 2, 3, 4 | `MACRO_COUPLING_BETAS` includes an energy coefficient, but neither `placeInputOrder` (`input-market.ts:709-713`) nor `dieselQuoteCentsPerL` (`machinery.ts:1178-1182`) passes `energyMovePct`; the helper defaults it to 0 and the doc states the energy leg has no on-farm ticker. | `input-market.ts#MACRO_COUPLING_BETAS#macroAdjustedUnitPriceCents#placeInputOrder`; `machinery.ts#dieselQuoteCentsPerL` | Add a priced energy index and pass `energyMovePct` at both callers, or remove the dead betas and correct the doc. | An energy move changes diesel/fertilizer quotes by the published beta. | A zero energy move leaves the commodity-only quote unchanged. |
| IB-05 | Medium | 6 | `input_delivery` is absent from `PAYABLE_SCHEDULED_KINDS` (`contractor_booking`, `lease_payment`, `coop_capital_call` only), so prepaid bulk buys never appear in `get_upcoming_obligations`. | `finance/obligations-night.ts#PAYABLE_SCHEDULED_KINDS#upcomingObligationItems` | Add optional post-delivery terms to the payable wall or document that bulk inputs are always prepaid. | A term-ordered input appears with a due day. | A prepaid-only order shows no payable item. |
| IB-06 | Low | 7 | No bulk-vs-just-in-time purchase-timing counterfactual or profitability floor is published; `V6_PERSONA_LENS_IDS` includes only `v6-fuel-tier-bulk-discount-farmer` (tiering, not timing), and the reference baseline is dated with seed 1 unprofitable. | `runner/scenario-library.ts#runLensCounterfactual#V6_PERSONA_LENS_IDS`; `docs/reference/scripted-year-baseline.json` (committed-artifact) | Publish a paired timing lens on a profitable seed with a reviewed floor. | Bulk timing shows a positive delta. | Overbuying shows non-positive delta and fails closed. |

Severity tally: High 2, Medium 3, Low 1. Total 6.

## Now fixed / resolved

None. All six prior v6 findings were re-verified and remain open in current source.
