# Stage 6 — Cost control: mineral spend against condition and survival gains

## Intended behavior (from lat.md)

"Compliance is a real cost and a real failure mode"; "Every money movement is a balanced posting against a fixed chart of accounts" (`lat.md/compliance-trade.md`, `lat.md/finance.md#Ledger`). For this persona, a mineral dose should trade input cost for condition/survival gains, and a copper mistake should post a vet bill.

## What works now (seed-1 probe)

- **Input cost is real and settled.** `order_input` for `sheep-mineral` (240 c/kg) / `mineral-mix` (200 c/kg) posts a catalog-priced purchase and lands an inventory lot; the dose consumes the lot's quantity and value (`src/farmbench/tools/registry/inputs.ts:30-50`, `src/farmbench/tools/livestock/registry-livestock-followups.ts:516-525`).
- **Copper treatment cost is real and posted.** `assessCopperPoisoning` computes `vetCostCents = 5000 + 750 × head` and `mineralsFollowup` posts a `veterinary` debit / `cash` credit with the ledger-derived `finance.cashCents` sync (`src/farmbench/engine/livestock-nutrition.ts:484-486`, `src/farmbench/tools/livestock/registry-livestock-followups.ts:555-589`). Probe: cash fell exactly 6500 c on a 2-head dose.
- **The +0.5 health bonus on supplement is real** (`src/farmbench/engine/livestock-nutrition.ts:191`), and health feeds `conditionDrift` indirectly when health > 0.85 with full feed/water (`src/farmbench/engine/livestock-reserves.ts:124-168`).

## What is broken or missing now

- **No measurable survival or condition return on mineral spend.** 20-day seed-1 A/B (full feed/water, 12 head): balanced run `{head:8, health:100, condition:5, flags:[], nav:26,318,405}` vs deficient run `{head:8, health:100, condition:5, flags:[copper,selenium,zinc,minerals low], nav:26,320,191}`. Identical head/health/condition; balanced NAV was ~1,786 c *lower* by the cost of the dose. Minerals buy no condition or survival. (MC-01/MC-02)
- **No cost/benefit readout.** The tool returns `mineralStatus`, `balance`, and copper fields but no "spend vs expected gain" figure, so an agent cannot judge whether a dose is worth its cost. (MC-02)
- **Published schema omits dosing/flag args.** `exportToolSchemas()` shows `manage_livestock` has `additionalProperties:false` with `inventoryLotId`, `quantityKg`, `quantityL` present but `deficiencyFlags`, `clearDeficiencies`, `moldRisk` absent. Dispatcher validation is open (`validationSchemaFor(..., closed=false)`), so probe calls worked; a strict native tool-caller following the published schema cannot send those keys. (`src/farmbench/tools/registry.ts:214-270,559-620`, `src/farmbench/runner/tool-validation.ts:38-60`.) (MC-07)

## Exact fixes

1. Give mineral balance a survival/production payoff: consume deficiency flags in `dailyMortality` and `conditionDrift` (Stage 2 fix 1) so a balanced herd out-survives or out-gains a deficient one; then a 20-day A/B must show lower mortality or higher NAV for the dosed herd.
2. Add a `mineralSpendCents` and `expectedGain` line to the `mineralsFollowup` result data (value of lot consumed + vet bill vs health/condition delta) so cost control is an explicit decision.
3. Add `deficiencyFlags`, `clearDeficiencies`, and `moldRisk` to `COMMON_TOOL_ARG_KEYS` / `TOOL_ARG_KEYS_BY_NAME` in `src/farmbench/tools/input-schema-fallbacks.ts` so the closed published schema matches what the handler accepts.
