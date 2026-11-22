# Stage 5 — Structure entry

Does the structure recorded by `convertFieldToEnergy` reflect damage — i.e. does a damaged structure reduce energy capacity? **The structure entry exists and is real NAV capital, but its `condition` never caps capacity, revenue, or payout.** Panels are invulnerable in production terms.

## What works

- `convertFieldToEnergy` (`src/farmbench/engine/diversified-enterprises.ts:352-479`) is a genuine mutation: it validates technology/field/crop/duplicate/cash/cap, posts an `equipment` debit + `cash` credit for capital and a `losses` debit + `accounts_payable` credit for decommission liability (`:387-412`), writes `field.energyUse` so cropping stops on that field (`:424-432`, the `energyUse` seam), appends an `EnergySite` (`:413-423,455-461`), and adds a `StructureState` (`:439-449`). The tool is registered with `fieldId`/`technology` args in `src/farmbench/tools/registry/diversification.ts:66-100`, and its fallback schema exposes `fieldId`, `field_id`, `technology` (`input-schema-fallbacks.json`). [[lat.md/enterprise-economics#Diversified enterprises]] [[lat.md/tool-domains#Schema fallbacks]]
- The structure entry mirrors the site: `id: site.id`, `name: '<technology> energy installation'`, `capacity: Math.round(field.acres)`, `capacityUnit: 'acres'`, `condition: 100`, `resaleValueCents: capital * DIVERSIFIED_RESALE_SHARE` (0.6, `:135,447`). `get_enterprise_status` returns the sites and economics (`diversification.ts:204-238`), and `retire_enterprise(energy)` removes both structures and sites (`:296-323`).
- `settleEnergyContracts` (`:481-540`) settles contracted cash once per year per site, posting `cash` debit / `other_income` credit. This is real money, not advisory.

## What is broken or missing for an AI agent

- **F-04 — condition is disconnected from capacity/revenue.** `EnergySite` has no `condition` field (`diversified-enterprises.ts:93-105`); the condition lives only on the separate `StructureState`. `settleEnergyContracts` sums `site.annualRevenueCents` for all un-settled sites (`:499-502`) with **no lookup of structure condition**. A panel structure at condition 0 pays exactly the same as one at 100. There is no derating function to call.
- **Capacity is only acres.** The structure records `capacity: field.acres, capacityUnit: 'acres'` (`:444-445`) — there is no panel count, kW rating, or damage-adjusted output state. The persona's "panels" are not first-class objects; they are a labelled structure plus a revenue number.
- **No field-level damage record joins to the site.** The hail result in agronomy is a transient quality multiplier (stage 3) and is never written to the field or site, so there is no severity input that could derate capacity even if a derating rule existed.
- **`get_enterprise_status` cannot show damage.** It returns `diversified` and `energyEconomics` but **not `state.structures`** (`diversification.ts:213-236`), so the agent cannot read the condition of the structure it just built. `get_field_status` (`observability.ts:91-208`) does not show `field.energyUse` either. [[lat.md/tool-catalog#Observation and memory]]
- **`repair_structure` exists but has no NAV payoff.** `src/farmbench/tools/registry/machinery-repair.ts:280-355` raises `structure.condition` at `resaleValueCents * gainApplied / 100` cost and posts a repair debit; because scoring ignores condition (stage 6), this is a cash loss with no restored value. The agent has no economically meaningful protect/repair decision on panels.

## How to fix

1. Put condition (or a `conditionPct`/`damagePct`) on `EnergySite` itself, or add a `structureId` link and read `StructureState.condition` in `settleEnergyContracts` (`diversified-enterprises.ts:482-540`); define `energyCapacityFactor(condition)` (e.g. linear 0 at 0%, 1 at 100%) and multiply `annualRevenueCents` by it at settlement, recording the realized revenue and applied factor in result data.
2. Replace the acres-only `capacity` with a published panel/kW rating per technology in `ENERGY_ECONOMICS` (`:71-80`) and derive capacity from condition, so "damaged panels reduce capacity" is testable.
3. Persist `hailDamagePct`/`lastStormDay` on the field/energy site from the agronomy hail path and use it as the derating input (stage 3 fix).
4. Extend `get_enterprise_status` (`diversification.ts:213-236`) to include the linked structures with `condition` and current `capacityFactor`, and surface a `structureCondition` field in `get_field_status`/`FieldObservation` (stage 1).
5. Make `repair_structure` restore NAV value: either recompute `resaleValueCents` from condition in `collectRawSums` (stage 6 fix) or give the repair path an explicit revenue-restoring effect consumed by energy settlement.

## Evidence

Source-verified: `diversified-enterprises.ts:71-80,93-105,135,352-479,481-540`; `diversification.ts:66-100,204-238,296-323`; `input-schema-fallbacks.json` (`convert_field_to_energy`); `storage-state.ts:9-24`; `machinery-repair.ts:280-355`; `observability.ts:91-208`. Runtime probe unavailable (environment EIO), see folder README.
