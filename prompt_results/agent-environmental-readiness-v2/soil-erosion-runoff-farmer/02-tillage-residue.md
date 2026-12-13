# Stage 2 - Tillage and residue choices

Tillage policy and residue cover set the erosion baseline for the season.

## What works

- `TILLAGE_POLICIES` publishes fuel, erosion, residue-retention and compaction
  multipliers for conventional, reduced, strip-till, no-till and ridge
  (`src/farmbench/engine/tillage-policy.ts:23-60`). No-till cuts erosion to
  0.25x and keeps 0.9 of residue. `source-verified`.
- `set_tillage_system` is a reachable `field_work` tool in phases M/A/E that
  persists the strategy on the field
  (`src/farmbench/tools/registry/field-work.ts:1690-1719`). `source-verified`.
- The policy is consumed by the agronomy erosion rate
  (`src/farmbench/engine/agronomy.ts:1480-1487`), by residue settlement and by
  phosphorus stratification (`agronomy.ts:1470-1479`), and a `till` order on a
  no-till field is refused (`lat.md/crops.md#Tillage strategy and field
  plans`). `source-verified`.
- Residue retention settles per tick through `tillagePolicySettlement`
  (`src/farmbench/engine/tillage-policy.ts`), and residue feeds the cover
  fraction (`soil.ts:1369-1377`). `source-verified`.

## Gaps

- The `set_tillage_system` tool description says it shapes "later till passes"
  but does not say it is free, permanent until changed, or that it changes the
  erosion complaint exposure. An agent has no in-tool feedback on the
  conservation benefit. `source-verified`.
- Cover is capped at 0.8 in practice: stand 0.6 plus at most 0.2 residue
  (`soil.ts:1369-1377`), and the erosion protection term bottoms at 0.05
  regardless. So residue choice cannot reduce erosion below the formula floor
  (see stage 4). `source-verified`.

## Agent consequence

Tillage choice is a real, reachable lever and the only one that can push the
erosion rate under the complaint threshold. Residue alone cannot.
