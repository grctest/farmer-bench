# Stage 6 - Damage settlement: is flood damage applied to equipment and stores, and in NAV?

## What works (source-verified)

- `applyFloodAssetExposure` writes real condition loss to machines, structures and infrastructure
  assets (`src/farmbench/engine/infrastructure-assets.ts#applyFloodAssetExposure`). Machines
  recompute `resaleValueCents` from the full-condition basis; structures go through
  `applyStructureConditionWrite`; assets stamp `failedAssetStamp` at the published threshold.
- NAV coupling is real: `scoring.ts` sums machinery and structures at their resale basis
  (`src/farmbench/engine/scoring.ts#computeNav`, machinery/structures buckets), so a condition
  write moves NAV.
- Damage is bounded and replay-safe: at most `MAX_FLOOD_EXPOSURE_DAMAGE_PCT` (15%) per event id,
  extra runoff budget up to `FLOOD_RUNOFF_EXTRA_DAMAGE_MAX_PCT` (10%), and
  `lastFloodDamageEventId` prevents a second charge for the same event.
- A `FLOOD_ASSET_DAMAGE` notice names the count of exposed assets and the enabling tool.
- A paired counterfactual lens exists: `machineLens('flood-machinery-emergency-farmer',
  'machine condition + resale', SOUND, WORN, ['recovered','submerged'])`
  (`src/farmbench/runner/lifecycle-drivers-environmental.ts`), so condition -> NAV is priced.

## What is broken or missing

- **Protection lasts one night.** `floodProtectedThroughDay`/`floodProtectedYearIndex` are written
  by `protectAssetsFromFlood` and immediately destructured away on the next exposure night; no
  code compares them to the clock (grep finds only writes and clears). A multi-day flood clears
  protection after the first night, and a sandbag taken on a later day protects nothing until the
  next event.
- **Cold-store factors are effectively unreachable and asymmetric.** `coldStore` is only set by
  `check_cold_chain`; a cold store takes half damage, and a protected cold store still takes half
  of the remainder (`COLD_STORE_FLOOD_DAMAGE_FACTOR` 0.5, `COLD_STORE_FLOOD_PROTECTION_FACTOR`
  0.5). `coldStoreDamagedIds` is returned but discarded by the caller, so no observation or
  settlement reads it.
- **No contents loss.** Only structure condition falls; there is no cold-chain or stored-product
  loss when a cold store is damaged.
- **Machine location is a proxy.** The exposure field id comes from the last work order bound to
  the machine, so a machine that was never scheduled is priced on the farm-wide default and a
  machine's real flood location is not tracked (`exposurePctFor(machineFieldId)`).
- Exposure stops once the incident escalates (Stage 5).

## How to fix

1. Honour the protection stamp: keep protection while
   `clock.yearIndex === floodProtectedYearIndex && clock.day <= floodProtectedThroughDay`, and
   charge each flood night up to the event expiry instead of once per event id.
2. Set `coldStore` from structure type/construction, let protection remove the remaining cold
   store exposure, and consume `coldStoreDamagedIds` in a cold-chain contents loss (milk, eggs,
   produce) or an observation at minimum.
3. Store a real machine location (field/yard) and use it for exposure.
4. Extend the event gate to escalated incidents (Stage 5).
