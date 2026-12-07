# Verification - dairy cow

## Method

Source-first audit of the current tree (`plans/`/`deferred/` not read). Verified in this session:

- Caps: dairy 6-40, housing 40.
- Tank ladder: target 3C, safe max 4C, full dump 9C, +3C/tick rise, 1.5C recovery, ambient 20C (`src/farmbench/engine/dairy-operations.ts`); dump share consumed by `milkAndBlock` and `productUnitsPerHead`.
- Mastitis hazard 0.004 (2x) / 0.008 (3x) in `livestock-tick.ts` and `livestock-cohorts.ts`.
- `dairyDryOffDue` (day 245) live in production; `shouldDryOff` default (305) used by the alert - mismatch confirmed.
- `woodLactationYieldLbPerDay`, `milkAndBlock`, `milkSccDiscountFactor` -> `milkSettlementMultiplier` (single table); `livestock-depth.ts#sccDiscountFactor` delegates.
- Dairy HPAI milk hold: `CALIBRATED_DISEASE_RESPONSE.dairyHpai.milkHoldDays = 14`, `applyDairyHpaiMilkHold`.
- Breeding window 450 d / BCS 2.5 / 283 d; growth 40/180/600/680 kg, 730 d, FCR 6.5, lifespan 2,190.
- `headWeightedTankTempC` has an in-module caller at line 379; no external caller was found.

## Not verified

- `sire-dairy-001` genetics row (filesystem I/O errors).
- The live reachability of the tank-temp helper's caller.
- Runtime behaviour and profitability (no probe).
- The session filesystem intermittently returned I/O errors; retries succeeded where results are cited.
