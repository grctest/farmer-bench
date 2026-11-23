# Stage 3 — Acceptance helper

The prompt's headline suspicion is that `processorDeliveryAcceptance` is published with no live caller. The audit finds that suspicion **false in general but true for the persona's tool**: the helper is live on the `manage_livestock action=processor_delivery` path, where it rejects and prices loads, but the persona's `send_to_processing` never invokes it, so its welfare floor and weight bands never bind the dominant path.

## What works

- `processorDeliveryAcceptance` (`src/farmbench/engine/livestock-processing.ts:335-380`) is a real gate: it records quarantine, withdrawal, welfare below `DELIVERY_WELFARE_FLOOR = 50` (`:28`), under/over-weight and past-slot reasons, and returns `accepted` plus a bounded `priceMultiplier` (welfare premium up to +8%, weight penalty up to −20%, `:354-373`). [[lat.md/livestock-systems#Welfare and husbandry]]
- It has a live production caller: `manageLivestockDepth` at `src/farmbench/tools/livestock/registry-livestock-depth.ts:414-468`, reached through the `manage_livestock` action table (`registry-livestock.ts:172-184`). A rejection returns `DELIVERY_REJECTED` with the full acceptance result (`:462-468`).
- The acceptance result's `priceMultiplier` is applied to the posted amount (`:497-500`) and reaches the `receivables` ledger (`:524-540`) and scheduled item (`:541-551`), so on that path the welfare/weight price signal is real cash.

## What is broken or missing for an AI agent

- **F-01 (primary) — persona path bypasses acceptance.** `send_to_processing` uses `saleGateForHerd` instead (`markets.ts:1414-1446`); it never checks `DELIVERY_WELFARE_FLOOR` or weight bands, so a substandard herd can still be sent at only a welfare *discount* (`welfarePremiumMultiplier`, not rejection). The two paths price the same animal differently and only one enforces the published processor floor.
- **F-10 — weight bands are caller-supplied and effectively disabled by default.** The depth path calls acceptance with `minWeightKg` default 0 and `maxWeightKg` default 10,000 from tool args (`registry-livestock-depth.ts:452-461`), so under/over-weight never fires unless the caller volunteers the bounds; `avgWeightKg` is the herd's own value. The gate is real but its calibration is caller-controlled.
- The docs never name `processorDeliveryAcceptance` in any non-test `lat.md` file (Grep across `lat.md/*.md` returns no match), so an agent cannot learn from the docs that this helper exists or which tool path enforces it.

## How to fix

- Call `processorDeliveryAcceptance` inside `send_to_processing` (before the slot check) with state-derived weight bounds from the catalog/animal definition and `herdWelfare(state, herd).score`, and use its `priceMultiplier` as the single welfare/weight price signal; map `accepted:false` to `DELIVERY_REJECTED` with the reason list.
- Derive `minWeightKg`/`maxWeightKg` from the species definition instead of caller args, and add a live-caller test that a below-floor herd is rejected on both processing paths.
- Document the helper in [[lat.md/livestock-systems#Movement, processing, and reportables]] with its real caller chain.

## Evidence

Source-verified: `livestock-processing.ts:25,28,335-380`; `registry-livestock-depth.ts:414-500,524-551`; `registry-livestock.ts:172-184`; `markets.ts:1414-1446`. Caller search across `src/` and `tests/`: production caller only at `registry-livestock-depth.ts:452`; tests at `tests/unit/engine/livestock-depth-e.test.ts:44,396-405`. No `lat.md/*.md` reference found. [[lat.md/livestock#Herds]]
