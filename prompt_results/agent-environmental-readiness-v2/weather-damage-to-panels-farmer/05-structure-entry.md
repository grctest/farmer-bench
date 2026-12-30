# 05 — Structure entry

## Scope

`convertFieldToEnergy` structure entry; does a damaged structure reduce energy
capacity?

## What the docs promise

`lat.md/enterprise-economics.md` says `convertFieldToEnergy` "records a solar/wind
site on the field and as a structure (so NAV and forced-liquidation haircuts
apply)", and `settleEnergyContracts` is the single kWh authority. It also says
`get_enterprise_status` publishes structure condition.

## Source evidence (`source-verified`)

- `src/farmbench/engine/diversified-enterprises.ts#convertFieldToEnergy` (line
  823) appends an `EnergySite` (`id: ENERGY-…`, `fieldId`, `technology`, `acres`,
  `capacityKw`, `performanceRatio`, …) and a matching structure record in
  `state.structures` (line ≈963): `{ id: site.id, name: "${tech} energy
  installation", capacity: acres, condition: 100, resaleValueCents:
  round(capitalCents * DIVERSIFIED_RESALE_SHARE) }` where
  `DIVERSIFIED_RESALE_SHARE = 0.6` (line 295).
- `settleEnergyContracts` (line 1060) looks the structure up by `site.id`, reads
  `energyCapacityFactor(structure?.condition ?? 100)` (line ≈1141) and scales
  `resourceKwh` by it:
  `kwhGenerated = round(resourceKwh * conditionFactor)`. Revenue is
  `max(floorCents, contractedKwh * buyCentsPerKwh)` with
  `ENERGY_CONTRACTED_FLOOR_SHARE = 0.4`.
- `energyCapacityFactor` (line 136) = `clamp(condition / 100, 0, 1)`.
- `get_enterprise_status` (`tools/registry/diversification.ts`, order 136)
  publishes `energySiteStatus[].condition` and `.conditionFactor`.
- The energy site does **not** feed on-farm power: `power-system.ts` has no
  `energySites` reader; the site is settled only through metered contracts/export.

## Runtime probe (`runtime-probed`)

Seed `1`, starting state with cash topped up, `convertFieldToEnergy(state,
'F-001', 'solar', clock)`:

- result `ok: true`, `siteId: ENERGY-0-1`, `capitalCents: 36_000_000`,
  `annualRevenueCents: 4_800_000`, `paybackYears: 7.5`;
- structure created at `condition: 100`, `resaleValueCents: 21_600_000`;
- `applyStructureWeatherDamage('hail', severity 1)` → `ENERGY-0-1` condition
  `100 → 60`, `stormDamagePct: 40`, `cause: 'hail'`;
- `energyCapacityFactor(60)` = `0.6`;
- `settleEnergyContracts` on an artificially day-360 clock returned `NOT_DUE`
  (settlement day 365), so the on-wire revenue impact was not exercised in the
  probe, but the code path reads the damaged condition.

## Status

- Evidence class: `source-verified` + `runtime-probed`.
- Outcome: **Works — a damaged structure does reduce energy capacity factor.**

## Gaps and fixes

1. **The energy contract floor blunts the capacity hit.** At condition 0 the
   site still pays 40 % of contracted revenue. That may be intended (a contracted
   floor), but an agent comparing repair cost to revenue impact will find the
   incentive weak. Publish the floor share and last-settled factor in
   `get_enterprise_status` (already published) and consider scaling the floor
   with `conditionFactor` when the installation is failed.
2. **`get_structure_status` uses `energyCapacityFactor` for every structure**
   even when it is not an energy installation; harmless today but misleading in
   the API. Scope `capacityFactor` to energy/digester structures or document it
   as "generic condition factor".
3. **No storm-hardening option** exists for panels (only `floodProtected`), so
   the "survive hail" edge is pure repair-after-the-fact. Consider a
   `harden_structure` tool or a hail-protection flag that raises the swath
   damage threshold.

