# Entity readiness audit — nitrogen fertilizer (`fertilizer-n`)

## Overall verdict

**Partially functional.** Technical support: **Partially functional** — catalog identity, cash purchase/inventory, state-derived pricing, N application into the soil pool, split/incorporation efficacy, runoff/leaching penalties, observation and settlement are source-verified; expiry is a caller label with an override, there is no published maximum rate, and the retention knob is ungated. Economic viability: **Not verifiable** by source alone; no fixed-seed 365-day dispatcher run was executed.

The audited question is whether ONE input (`fertilizer-n`) is simulated end to end: catalog identity, purchase/inventory, application mechanics, best/worst use, enterprise effect, observation and economics. Current source implements a live loop `order_input -> placeInputOrder -> start_work_order (fertilize_soil) -> completion -> applyNutrients -> yield/NAV`, but three gate/authority gaps remain.

## Persona and evidence basis

Fixed seed/ruleset/scenario/horizon: seed `'farmbench'` default Night seed; ruleset `standard`; opening scenario has a corn stand with prescriptions and cash; horizon 365 days. The persona buys and applies N in the correct window and rate, verifies the soil state change and measures the result. **No dispatcher probe, `bun test`, live provider or check chain was run** (no authorization). Current claims are **source-verified**; prior packs **historical/committed-artifact**; nothing **runtime-probed**.

- Product: `fertilizer.json#fertilizer-n` (one of three fertilizer products).
- Scope: corn reference N 148 lb/ac, removal 0.90 lb/bu at harvest.
- Authority helpers: `fertilizer.ts#isFertilizerProductId`, `#fertilizerNutrientApplication`; `soil.ts#applyNutrients`.

## Stage index

1. [01 Identity/catalog](stage-01-identity-catalog.md) · 2. [02 Purchase/inventory](stage-02-purchase-inventory.md) · 3. [03 Application mechanics](stage-03-application-mechanics.md) · 4. [04 Best/worst use](stage-04-best-worst-use.md) · 5. [05 Enterprise effect](stage-05-enterprise-effect.md) · 6. [06 Observation/alerts](stage-06-observation-alerts.md) · 7. [07 Failure/recovery](stage-07-failure-recovery.md) · 8. [08 Profit/repeatability](stage-08-profit-repeatability.md) · [Findings](findings-and-fixes.md) · [Verification](verification.md)

## Ranked findings

- **F-I1 [High]** expiry is a caller-supplied label with an override; persisted lots not consulted on the application path
- **F-I2 [Medium]** no hard upper bound on application rate (only positive-finite check)
- **F-I3 [Medium]** `nitrogenRetentionFactor` is an ungated engine knob with no tool-level binding
- **F-I5 [Medium]** economic viability not established by source
- **F-I4 [Low]** fallback schemas over-advertise ignored arguments

**Now-fixed/removed items:** none fixed by recent source changes. F-I1's premise was re-verified against current source (`nutrient-timing.ts` 340-356, `registry-work-orders.ts` 1040-1065) and remains. Confirmed-positive (not fixes): prices/units are state/catalog-derived; N efficacy (split + incorporation) is applied from state at completion; P/K thresholds are live for the separate P/K entity.
