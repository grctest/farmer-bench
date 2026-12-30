# 03 — Species mapping

## Scope

Trace `speciesForLivestockProduct`; does an unmapped piglet id resolve, fall back to beef-calf, or silently no-op?

## Source trace

`src/farmbench/tools/livestock/registry-livestock-sales.ts#speciesForLivestockProduct` (line 148) is a switch:

| productId | species |
|---|---|
| `eggs`, `spent-hens` | `layer` |
| `milk` | `dairy_cow` |
| `wool`, `lamb`, `weaned_lamb` | `sheep` |
| `pork`, `piglet`, `weaned_piglet` | `swine` |
| `beef-calf`, `cull-cow` | `beef_cow_calf` |
| `graded-carcass` | `feedlot` |
| `meat-chicken` | `broiler` |
| anything else | `null` |

`speciesIdsForLivestockProduct` (line 175) widens `cull-cow` to `['dairy_cow','beef_cow_calf']` and `graded-carcass` to `['feedlot','beef_cow_calf']`.

Live callers of the mapping (`src/` grep):

- `sellLivestockProduct` (`registry-livestock-sales.ts:1478`) — welfare pressure by species.
- `registry-livestock-sales.ts:186` (`speciesIdsForLivestockProduct`) — welfare/herd gate list.
- `registry.ts:1124` — protocol/observation filtering.
- `market-channels.ts:572` — `sell_direct` routing.

The prompt's suspicion — "an unmapped piglet id silently no-ops or misroutes to beef-calf" — is **not confirmed**: `piglet` resolves explicitly to `swine`.

## Runtime evidence (`runtime-probed`, seed 1)

`probes/probe-mapping.ts`:

- `speciesForLivestockProduct('piglet') === 'swine'`
- `speciesForLivestockProduct('beef-calf') === 'beef_cow_calf'`
- `speciesIdsForLivestockProduct('piglet') === ['swine']`

`probes/probe-loop.ts` (fixture-probed chain): the `sell_product { product: 'piglet' }` call removes `swine` head and settles at 5,000¢/head. No misroute to `beef-cow`.

## Dead / unreachable mapping entries

`speciesForLivestockProduct` maps two product ids that **do not exist in the catalog**:

- `weaned_lamb` → `sheep`
- `weaned_piglet` → `swine`

`weanedSaleProductId` (`src/farmbench/engine/livestock-growth.ts:269`) returns `beef-calf`, `lamb` or `piglet`, never `weaned_*`. A `sell_product` call with `product: 'weaned_piglet'` returns `NOT_FOUND` / `rawCode: 'UNKNOWN_ID'` because the catalog lookup fails before the mapping is consulted. This is dead branch code in a hot mapping switch.

## Species-role nuance (low)

`weanFollowup` (`src/farmbench/tools/livestock/registry-livestock-followups.ts:1498`) calls `weanedSaleProductId(herd.speciesId)` with the species string only. `weanedSaleProductId('swine')` resolves the role via `resolveLivestockRoleBaseline('swine')`, which always normalises to `swine_finish`, so a breeding-sow herd (`speciesId: 'swine'` with `sowHead > 0`) would still be offered `piglet` as its weaned sale product even though `swine_sow` is documented to have no weaned outlet. The herd-level role helper `livestockRoleForHerd` exists but is not consulted here.

## What works

- Both target young-stock ids map to the correct live species, not to a fallback.
- `isMappedLivestockProduct` gates unmapped ids to a clean `INVALID_SALE` instead of silently minting cash.
- Cross-species cull products (`cull-cow`, `graded-carcass`) widen correctly.

## What is broken or missing for an AI agent

- **F-05 (Low): `weaned_lamb` / `weaned_piglet` are dead mapping entries** — they advertise products that do not exist in the catalog.
- **F-07 (Low): species-only role resolution lets a sow herd wean to `piglet`** (`weanFollowup` / `weanedSaleProductId`), contradicting `swine_sow` having no weaned outlet.

## Fix

- Delete the `weaned_lamb` and `weaned_piglet` cases from `speciesForLivestockProduct`.
- Change `weanedSaleProductId` to accept the herd's resolved role (`livestockRoleForHerd`) or pass `sowHead` through, so a sow herd returns `null`.

## Status

- Evidence class: `source-verified` + `runtime-probed`
- Outcome: **pass for piglet and beef-calf**; dead entries and a role edge case remain.
