# Entity readiness audit — lime (`lime`, soil amendment)

## Overall verdict

**Partially functional.** Technical support: **Partially functional** — catalog identity, purchase/inventory, state-derived pH response with incorporation lag, `phQualityFactor` effect on yield, and observation/settlement are source-verified. The prompt's premise that lime is "the only catalog soil amendment" is false (five amendments exist), its unit conversion is unresolved, fallback schemas over-advertise ignored keys, and entity economics are not established by source. Economic viability: **Not verifiable** — no fixed-seed 365-day dispatcher run was executed.

The audited question is whether ONE lime input is simulated end to end. Current source implements `order_input -> placeInputOrder -> start_work_order (lime) -> applyLimeWorkOrder -> soil pH -> phQualityFactor -> yield/NAV`, including a surface-only 30% credit with pending incorporation taken on a later tillage pass (the documented lag).

## Persona and evidence basis

Fixed seed/ruleset/scenario/horizon: seed `'farmbench'` default; ruleset `standard`; opening scenario has cash and a soil pH below neutral; horizon 365 days. The persona checks inventory/price, applies lime in the right window/rate, verifies the pH change and measures the result. **No dispatcher probe, `bun test`, live provider or check chain was run** (no authorization). Current claims are **source-verified**; prior packs **historical/committed-artifact**; nothing **runtime-probed**.

- Catalog: `soil_amendment.json#lime` — one of five soil amendments (`lime`, `compost`, `biochar`, `mycorrhizal_inoculant`, `seed_treatment`); `base_price.unit = 't'` with note "intended ton conversion is unresolved".
- Application: `applyLime` (`soil.ts` 672-684) shifts pH toward 6.8 by `min(1, tonsPerAcre/2)`; `phQualityFactor` (690-697) 1 in [6,7], down to 0.7 at pH 5/8.
- Rate bound (live): `createLimeWorkOrder` (`registry-work-order-lime.ts` 57-60) rejects `tonsPerAcre > 10` with `VALIDATION_ERROR`.

## Stage index

1. [01 Identity/catalog](stage-01-identity-catalog.md) · 2. [02 Purchase/inventory](stage-02-purchase-inventory.md) · 3. [03 Application mechanics](stage-03-application-mechanics.md) · 4. [04 Best/worst use](stage-04-best-worst-use.md) · 5. [05 Enterprise effect](stage-05-enterprise-effect.md) · 6. [06 Observation/alerts](stage-06-observation-alerts.md) · 7. [07 Failure/recovery](stage-07-failure-recovery.md) · 8. [08 Profit/repeatability](stage-08-profit-repeatability.md) · [Findings](findings-and-fixes.md) · [Verification](verification.md)

## Ranked findings

- **F-L0 [Medium]** "only catalog soil amendment" premise is stale; lime's ton conversion unresolved
- **F-I5 [Medium]** economic viability not established by source
- **F-I4 [Low]** fallback schemas over-advertise ignored arguments

**Now-fixed/removed items:** two stale findings were removed as not applicable on current source — **F-I2 (no rate ceiling)** is false for lime: `createLimeWorkOrder` enforces a 10 t/ac ceiling (`registry-work-order-lime.ts` 57-60), while the stale pack had copied the fertilizer work-order path; **F-I1 (expiry caller label)** is fertilizer-specific and does not apply to a soil amendment. Neither was a recent source change; both were misapplied findings. No genuine prior finding was fixed by recent source changes. Confirmed-positive: incorporation lag is live (surface pass 30% now, remainder credited on a later tillage pass — `crop-operations.ts` 435-438, 1468+).
