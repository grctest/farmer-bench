# Findings and fixes: `fertilizer-n`

Counts: **Critical 0 · High 0 · Medium 3 · Low 5**.
All findings are source-verified. Runtime behaviour is **not re-probed** (no probe authorized).

---

## N-1 (Medium) Rain-driven urea volatilisation is unreachable from the live application

- **Evidence class:** source-verified.
- **Where:** [[../../../src/farmbench/engine/crop-operations.ts]]:508-515 passes `rainMmBeforeIncorporation: 0`; [[../../../src/farmbench/engine/nutrient-timing.ts]]:321-326 defines the 0.55 loss at ≥15 mm.
- **Why it matters:** the tool advertises that unincorporated surface urea loses efficacy after rain, but the live caller can only ever take the 0.8 branch. The stronger penalty is dead code, so an agent cannot observe the documented worst case.
- **Exact fix:** thread the persisted rainfall since application (or the field's rain record for the window) into the completion call instead of the literal `0`; keep 0 only when no record exists.
- **Positive regression:** unincorporated urea completed after 20 mm rain → retention factor includes 0.55 and a `urea_unincorporated_before_rain` warning.
- **Negative regression:** incorporated urea, or <15 mm rain → factor stays 1 or 0.8 respectively.
- **Re-verified:** `crop-operations.ts:508-515` (literal `rainMmBeforeIncorporation: 0`); `nutrient-timing.ts:305-331`. The history-based helper `ureaIncorporationEfficacyFromHistory` already exists (`nutrient-timing.ts:102-126`), so the fix can call it with the field weather history instead of new plumbing (source-verified).

## N-2 (Low) Dead `expiredOverride` field; F-I1 bypass not reproducible

- **Evidence class:** source-verified.
- **Where:** `isFertilizerProductExpired` declares `expiredOverride` but never reads it ([[../../../src/farmbench/engine/nutrient-timing.ts]]:379-396). Caller expiry keys are collected as ignored ([[../../../src/farmbench/tools/registry-work-orders.ts]]:1196-1214) and the check uses the lot's expiry day (registry-work-orders.ts:1370-1387).
- **Why it matters:** a caller cannot bypass `EXPIRED_PRODUCT` today (the prior F-I1 claim is no longer reproducible), but the dead parameter invites a future caller to believe an override exists.
- **Exact fix:** remove `expiredOverride` from the input type, or implement and gate it explicitly.
- **Positive regression:** an expired lot (expiryDay < currentDay) → `EXPIRED_PRODUCT`.
- **Negative regression:** a non-expired lot with a caller-supplied `expiryDay` → order accepted and the caller value echoed as ignored.
- **Re-verified:** `nutrient-timing.ts:379-396` (`expiredOverride` declared, never read); `registry-work-orders.ts:1196-1214,1370-1397` (source-verified). Scope note: `expiredStock` is echoed as ignored yet actually consumed at `:1374-1382`; `expiryDay`/`productExpiryDay` on inventory lots (`state/storage-state.ts:198-200`) are never populated by input delivery, so `EXPIRED_PRODUCT` is triggered only by the caller's own flag or an `EXPIRED` lot id, not by lot age.

## N-3 (Low) F-I2 "no max application rate" is stale

- **Evidence class:** source-verified.
- **Where:** `FERTILIZER_MAX_RATE_LB_PER_ACRE` ([[../../../src/farmbench/engine/nutrient-timing.ts]]:418-430) and `RATE_ABOVE_MAX` ([[../../../src/farmbench/tools/registry-work-orders.ts]]:1304-1320).
- **Why it matters:** a dated audit caveat would otherwise be re-reported as open. The cap exists.
- **Exact fix:** none in source; retire the stale caveat. Optionally make the cap crop-specific rather than a flat 250.
- **Positive regression:** rate 251 on corn → `RATE_ABOVE_MAX`.
- **Negative regression:** rate 250 → accepted.
- **Re-verified:** `nutrient-timing.ts:418-463`; `registry-work-orders.ts:1304-1320` (source-verified).

## N-4 (Low) All applied N is booked as nitrate

- **Evidence class:** source-verified.
- **Where:** [[../../../src/farmbench/engine/soil.ts]]:777-786.
- **Why it matters:** urea/ammonium is immediately leachable and the ammonium pool is only ever reduced, so N-form timing cannot be represented.
- **Exact fix:** split applied N between `ammoniumNitrogenKgHa` and `nitrateNitrogenKgHa` by form/nitrification rate, then nitrify over time.
- **Positive regression:** a fall application shows a larger ammonium share and less immediate leaching.
- **Negative regression:** total mineral N after application is unchanged.
- **Re-verified:** `soil.ts:777-787` (source-verified).

## N-6 (Medium) No direct over-application burn penalty for corn

- **Evidence class:** source-verified.
- **Where:** `nitrogenFruitSetFactor` only penalizes pumpkin/dry-bean excess and corn VT shortage ([[../../../src/farmbench/engine/crop-nutrients.ts]]:92-110); the rate cap is the only hard bound (nutrient-timing.ts:418-430).
- **Why it matters:** near-cap N is not demoted by a burn term, so "worst use" is weaker than documented; the penalty is indirect (leaching, pH).
- **Exact fix:** add a crop-general excess-N burn/lodging factor applied when applied N far exceeds the credited recommendation, settled in `applyCropNutrientUptake`.
- **Positive regression:** 250 lb/ac on corn after soybean → quality below an MRTN-rate application.
- **Negative regression:** 148 lb/ac → no burn penalty.
- **Re-verified:** `crop-nutrients.ts:92-125` (the cited range ended at 110 but the corn VT branch is at `:121-123`), `nutrient-timing.ts:418-430` (source-verified).

## N-7 (Low) No standing N-sufficiency alert

- **Evidence class:** source-verified.
- **Where:** only the order-time `corn_underfed` warning exists ([[../../../src/farmbench/tools/registry-work-orders.ts]]:1494-1498); no alert is emitted from `buildObservation`.
- **Why it matters:** an agent gets advice only after booking.
- **Exact fix:** emit a field alert when soil N sufficiency projects below a published threshold at the current stage.
- **Positive regression:** a deficient corn field raises an alert naming `fertilise_field`.
- **Negative regression:** an adequately supplied field stays quiet.
- **Re-verified:** `registry-work-orders.ts:1494-1498`; no N-sufficiency alert found in `observe-alerts.ts` (source-verified).

## N-8 (Low) No duplicate-application guard

- **Evidence class:** source-verified.
- **Where:** `createFertilizerWorkOrder` ([[../../../src/farmbench/tools/registry-work-orders.ts]]:1190) has no idempotency key; duplicates are bounded only by inventory reservation (registry-work-orders.ts:1603-1629).
- **Why it matters:** a retried call silently doubles the application when inventory allows.
- **Exact fix:** reject an identical open order on the same field/product/day/rate, or accept an idempotency key.
- **Positive regression:** a second identical call → `DUPLICATE_ORDER`.
- **Negative regression:** a deliberate split at a different stage → accepted.
- **Re-verified:** `registry-work-orders.ts:1190,1603-1629` (source-verified).

## N-9 (Medium) Economics not evidenced

- **Evidence class:** source-verified (absence of calibration).
- **Where:** uptake/sufficiency are provisional ([[../../../lat.md/nutrient-herd-detail.md]]:19); no committed N-response reconciliation exists.
- **Why it matters:** the entity's profitability cannot be claimed from source, and one seed would not establish it anyway.
- **Exact fix:** add a committed, fixed-seed N-response benchmark (cost vs realized yield) with a published band, or explicitly mark the entity non-evaluable economically.
- **Positive regression:** a committed report reproduces the same net return for seed 42.
- **Negative regression:** a zero-N control yields a lower return by a documented margin.

## Enhancement pass summary

- N-1: Confirmed, Medium kept; the rain-history helper already exists (`nutrient-timing.ts:102-126`), so the fix is smaller than stated.
- N-2: Corrected, Low kept; scope fixed (`expiredStock` is consumed despite being echoed as ignored; no inventory lot carries expiry metadata).
- N-3: Confirmed, Low kept.
- N-4: Confirmed, Low kept.
- N-6: Corrected, Medium kept; cited line range fixed to `crop-nutrients.ts:92-125`.
- N-7: Confirmed, Low kept.
- N-8: Confirmed, Low kept.
- N-9: Confirmed, Medium kept (economics not evidenced).
- New findings: none (no additional defect met the evidence standard).
- Counts: confirmed 6, corrected 2, invalidated 0, new 0.
