# 2. Settled gross

**Requirement:** `cropShareSettlementCents` and `settleDueCropShare` must split the engine-derived gross, not a caller figure.

## Design basis

- `lat.md/land-water.md#Leases`: `cropShareSettlementCents` divides gross by the landlord share; `settleDueCropShare` settles crop-share leases and releases the reserved lot on settlement; `get_lease_status` publishes pending settlements.
- `lat.md/finance-night.md#Transfers and compliance`: every transfer is tied to a persisted event/settlement.
- `lat.md/land-water.md#Leases`: `settle_crop_share` and `lease_pasture` are the only allowed contract entry points.

## Source paths

- `src/farmbench/engine/leases.ts#cropShareSettlementCents` (line 30) → validates finite/non-negative gross and `(0,100)` share.
- `src/farmbench/engine/lease-engine.ts#settleDueCropShare` (line 1192) → sells the reserved bu lot via `sellSpotLot`, then calls `cropShareSettlement(sold.grossRevenueCents, sharePct, 0)`.
- `src/farmbench/tools/registry/leases.ts#settle_crop_share` (line 1921) → derives revenue from `leasedFieldRevenueCents` (flex) or `delivered * cropShareLotPriceCents` (crop-share); `revenueCents`, `priceCentsPerUnit`, `landlordSharePct`, `inputCostCents` are recorded in `ignoredArgs`.
- `src/farmbench/tools/input-schema-fallbacks.ts` line 750 → `revenueCents` is `unsupported`.

## Observed (seed 1, `runtime-probed`)

| Case | Result |
|---|---|
| Direct handler, crop-share, 100 bu corn @ 460c, caller `revenueCents: 1`, `priceCentsPerUnit: 1`, `landlordSharePct: 1`, `inputCostCents: 999999` | `code: OK`; `revenueCents: 46000`, `priceCentsPerUnit: 460`, `landlordCents: 23000`, `tenantCents: 23000`; `ignoredArgs` lists all four caller fields; scheduled item `amountCents: 46000` |
| `settleDueCropShare` (same Night) | `changed: true`; cash `+23000`; `rent` account `23000`; lot `1000 → 900 bu`; `CROP_SHARE_SETTLED`; NAV total `22705700 → 22682700` |
| Fixed lease | `VALIDATION_ERROR`, `only crop_share and flex leases settle through shares` |
| Flex lease, caller `revenueCents: 1` via dispatcher | `VALIDATION_ERROR`, `unsupportedArgs: ["revenueCents"]` |
| Flex lease, no caller gross | `OK`; engine revenue from posted `crop_sales` `40000c`; landlord posts `108000c` (annual-rent floor) |
| Crop-share via dispatcher with `quantity: 100` | **`VALIDATION_ERROR` `must NOT have additional properties`** |

## Rejection codes and score effects

- Caller gross is never used: handler ignores it, and the dispatcher rejects `revenueCents` as an unsupported argument before the handler runs.
- Engine split is exact: 50% landlord / 50% tenant (`CROP_SHARE_FIFTY_FIFTY_PCT`), rounded via `cropShareSettlement`.
- Settlement moves cash `+23000c` and reduces NAV by 23,000c (inventory sold at book value 460c; no gain/loss).

## Verdict

**Fail (public path blocked; engine arithmetic correct).**

The engine path is state-derived and correct, but a real crop-share lease cannot be settled through the public dispatcher: supplying `quantity` causes `normalizeToolArgKeys` (`src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`, line 354) to mirror `quantity` → `quantityKg` (line 392), while the declared `settle_crop_share` schema has `additionalProperties: false` without `quantityKg`. Ajv rejects the call. `bushels` passes validation but the handler only reads `quantity`, so it is echoed/ignored and delivery fails with `quantity: 0`.

## Fix

- `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`: only mirror `quantity → quantityKg` for tools whose handler reads `quantityKg` (pass the tool name, or move the mirror into those handlers). This stops the `settle_crop_share` collision.
- Or, minimally: declare `quantityKg` as an accepted (ignored) property on `settle_crop_share` in `src/farmbench/tools/registry/leases.ts`.
- Add a dispatcher-level regression test (`invokeTool(session, 'settle_crop_share', { leaseId, lotId, quantity })`); existing tests call the handler directly and miss this.
