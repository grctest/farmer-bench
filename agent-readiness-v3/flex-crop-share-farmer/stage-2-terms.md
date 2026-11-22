# Stage 2 — Terms (fixed, flex-with-trigger, and 50/50 crop-share)

## Intended behavior

The persona's whole edge is the term sheet. `lat.md/land-water#Leases` states that fixed, flex and 50/50 crop-share terms are the only allowed contracts and names `flexLeaseRentWithTriggerCents`, `cropShareFiftyFiftyCents` and `grazingLeaseCents` as their math, reached through `settle_crop_share` and `lease_pasture`. A flex lease should charge base rent plus a share of revenue above a trigger; a crop-share lease should split gross and input cost 50/50; a fixed lease should charge contracted cash. The terms must be expressible as tool arguments and enforced on schedule.

## What works now

- `create_lease` advertises and validates four structures via `LEASE_STRUCTURES` (`src/farmbench/tools/registry/leases.ts:37-42`, `:117-125`); seed 1 created `fixed` (hill_quarter_160, 160ac @ 28,000¢ → 4,480,000¢), `flex` (river_bottom_80, 80ac @ 30,000¢ → 2,400,000¢) and `crop_share` (irrigated_120, 120ac at the default 27,000¢/ac band → 3,240,000¢), each materializing a leased parcel and a field (P2). The default rate comes from `STORY_COUNTY_LAND.cashRentCentsPerAcre.overall` (`leases.ts:102-106`).
- `createLeaseAgreement` records `structure`, `parcelId` and `source`, validates non-negative whole-cent rent, and calls `splitLeaseRent` (`src/farmbench/engine/lease-engine.ts:50-104`); the seeded 900,000¢ lease splits evenly into `[450000,450000]` (P1).
- The cycle-flex formula is live: `leaseStructureSettlement({structure:'flex'})` computes `annualRent × (1 + (cycle−1) × flexSharePct)` with the cycle clamped to 0.6–1.4 (`lease-engine.ts:332-371`, `:501-549`); seed 1 produced 2,640,000¢ from a 2.4M base at cycle 1.2 and 50% share (P4).
- 50/50 crop-share math is live and validated: `cropShareFiftyFiftyCents` splits revenue minus seed/fertilizer/chemical/drying costs evenly (`src/farmbench/engine/parcel-transfers.ts:79-115`), and `cropShareSettlement` routes the 0.5 case to it (`lease-engine.ts:287-310`). Seed 1: 1,000 bu × 200¢ = 200,000¢ → 100,000¢ landlord / 100,000¢ tenant (P3); with 20,000¢ input cost the general path gives 90,000¢ / 90,000¢ (P11).
- The trigger-flex math itself is correct: `flexLeaseRentWithTriggerCents` returns `base + max(0, revenue−trigger) × bonusSharePct` (`parcel-transfers.ts:53-77`), and `leaseStructureSettlement` calls it when `revenueCents` and `triggerCents` are present (`lease-engine.ts:347-361`).

## What is broken / missing now

1. **Trigger-flex is unreachable through the public tool surface (F3, High).** The handler reads `revenueCents`, `triggerCents` and `bonusSharePct` (`src/farmbench/tools/registry/leases.ts:519-542`), and the engine implements the formula, but `triggerCents` and `bonusSharePct` are absent from the closed validation key sets in `src/farmbench/tools/input-schema-fallbacks.json` (both `all` and `tools.settle_crop_share`, while `commodityCycleIndex`, `flexSharePct` and `revenueCents` are present). Dispatch rejects the call with `VALIDATION_ERROR: must NOT have additional properties` (P5). The persona cannot negotiate a revenue-trigger term at all; only cycle-flex is playable.
2. **`flexLeaseRentCents` is a dead wrapper (F14, Low).** It delegates to `leaseStructureSettlement` (`lease-engine.ts:399-410`) but has zero callers; the live flex path calls `leaseStructureSettlement` directly. Similarly `cropShareSettlementCents` in `leases.ts:33-48` forces input cost to zero and is only publicly exported, never used in settlement.
3. **Structure is caller-asserted at settlement, not derived from the agreement (F4, High; see stage 5).** `settle_crop_share` defaults `structure` to `'crop_share'` from an argument and never checks `agreement.structure` (`leases.ts:507-514`), so the "crop-share" and "flex" term a player thinks they have is not the one enforced at Night.
4. **The CSR2-based rent helper is unwired (F14, Low).** `storyCountyCashRentCentsPerAcre` in `src/farmbench/engine/calibrated-finance.ts` has no caller; `create_lease` uses the flat overall band. Soil-quality differentiation of negotiated rent is not reachable.

## Exact fixes

- **F3:** add `triggerCents` and `bonusSharePct` to `all` and `tools.settle_crop_share` in `src/farmbench/tools/input-schema-fallbacks.json` (or give `settle_crop_share` a hand-written `inputSchema`), then verify a trigger-flex call posts `base + max(0, revenue−trigger) × bonusSharePct` at Night.
- **F4:** derive `structure` from the resolved `agreement` in `settle_crop_share` instead of a free-form argument, and reject when it is not `crop_share` or `flex` (stage 5).
- **F14:** either wire `flexLeaseRentCents` and the CSR2 rent helper into the creation/settlement paths or delete them so unused-export checks stay clean; use `storyCountyCashRentCentsPerAcre` for `create_lease` defaults when the catalog parcel has a CSR2 value.
- Keep the existing `LEASE_STRUCTURES` validation and positive-rent checks; they are the reason empty/zero-rent leases no longer break Night (F1, fixed).
