# Flood-machinery emergency farmer — findings and fixes

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days, runtime not re-probed.

## F1 — [High] Flood asset damage is one-shot per event and protection lasts one night

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/infrastructure-assets.ts:1636-1682,1726-1728,1772-1774`;
  `src/farmbench/engine/events.ts:1197-1218`.
- **Why:** `applyFloodAssetExposure` returns an asset unchanged when `lastFloodDamageEventId === eventId`, and
  clears `floodSafe`/`floodProtected` in the same call. A flood lasts 12 ticks (3 days), but each exposed asset is
  charged at most once and a sandbag protects only the first night. A 15% condition budget is the whole
  consequence of a multi-day flood.
- **Exact fix:** key damage per event-night (e.g. `eventId:day`) with a per-event cumulative budget, and keep
  protection for the event duration (`floodProtectedThroughDay` is already stamped but not honoured).
- **Positive regression:** an unprotected asset loses condition on each flood night up to the budget; a
  protected one loses nothing for all nights of the event.
- **Negative regression:** a non-flood event does not clear protection or charge damage.
- **Re-verified:** `src/farmbench/engine/infrastructure-assets.ts:1636-1682` (machines), `:1698-1755`
  (structures), `:1756-1787` (infrastructure assets); `src/farmbench/engine/events.ts:1197-1218`
  (source-verified). Protection is stripped at `:1666-1679`, `:1699-1712`, `:1758-1771` before the
  one-shot check, and `floodProtectedThroughDay`/`floodProtectedYearIndex` are only ever stamped by the
  targeted tool (`:1589-1613`); the playbook actions set the bare flag without a horizon
  (`src/farmbench/engine/emergency-response.ts:250-269`), so there is no through-day to honour.
- **Fix assessment:** Valid. Keep the targeted tool's through-day stamp as the single protection horizon
  and have the playbook actions call the same stamping helper rather than writing bare booleans.

## F2 — [High] Cold stores are only marked by an unrelated power-outage action

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/emergency-response.ts:270-278`; opening structures
  `src/farmbench/engine/scenario.ts:119-151`.
- **Why:** `coldStore: true` is written only when a `power_outage` incident's `check_cold_chain` action is performed.
  No opening structure carries it and no build/acquire tool stamps it. Flood cold-store damage
  (`infrastructure-assets.ts:1713-1745`) is therefore unreachable in a normal flood year.
- **Exact fix:** stamp `coldStore` on cold-store structures at scenario/build time (and expose it), rather than
  deriving it from a different incident's response.
- **Positive regression:** an opening cold store is damaged by a flood and protected by sandbags.
- **Negative regression:** a plain barn is unaffected by the cold-store factor.
- **Re-verified:** `src/farmbench/engine/emergency-response.ts:270-278` (source-verified).
- **Correction:** the power-outage action marks *every* structure `coldStore: true` (`:273-277`), not just
  actual cold stores, so once reached it makes the whole farm's structures eligible for the 0.5x cold-store
  factor. The `coldStoreDamagedIds` output of `applyFloodAssetExposure`
  (`src/farmbench/engine/infrastructure-assets.ts:1649`, `:1834`) is also never consumed by any caller.
- **Improved fix:** mark cold-store capability on the structure catalog/state (with an observation field),
  never from an incident action; drop or consume `coldStoreDamagedIds`. — [Medium] Flood playbook actions protect the entire farm, not the at-risk assets

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/emergency-response.ts:250-269`.
- **Why:** `move_machinery` sets `floodSafe` on every machine and `sandbag` sets `floodProtected` on every
  structure, for 3,500c and 2,500c. This makes the targeted `protect_flood_assets` tool (by assetId) redundant
  and makes mitigation far cheaper than the damage it avoids.
- **Exact fix:** accept a target list (or the flooded field's assets) and stamp only those, mirroring
  `protectAssetsFromFlood`.
- **Positive regression:** moving one machine protects only that machine.
- **Negative regression:** the untargeted call is refused with a validation error.
- **Re-verified:** `src/farmbench/engine/emergency-response.ts:250-269` (source-verified): `move_machinery` sets `floodSafe` on every machine and `sandbag` sets `floodProtected` on every structure. The targeted tool is `protect_flood_assets` (`src/farmbench/tools/registry/infrastructure.ts:786-875`).
- **Fix assessment:** Valid. Note the playbook actions do not stamp `floodProtectedThroughDay`; routing them through `protectAssetsFromFlood` (`src/farmbench/engine/infrastructure-assets.ts:1569`) would fix F3 and F1 together.

## F4 — [Medium] `major_flood` has no live trigger and is declared-only metadata

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/calibrated-weather.ts:332-341,412-426`.
- **Why:** unlike derecho/heat dome, `major_flood` carries no `liveTrigger`, so `extremeTriggerBasis` reports
  `unmodelled`. The actual flood comes from the separate catalog event (`events.json:49-57`). An agent reading
  the extreme outlook cannot connect the two.
- **Exact fix:** either add a live trigger keyed to heavy precipitation/soil saturation, or document the catalog
  event as the live realisation of `major_flood`.
- **Positive regression:** the outlook explains how a flood actually fires.
- **Negative regression:** other extremes keep their basis.
- **Re-verified:** `src/farmbench/engine/calibrated-weather.ts:332-341` (no `liveTrigger` on `major_flood`), `:412-426` (`liveTriggerKind: 'unmodelled'`), `src/farmbench/engine/events-breadth.ts:26` (source-verified). The catalog flood event is `src/farmbench/catalog/data/events/events.json:49-57`.

## F5 — [Medium] Protected cold stores are still damaged by half of the exposure

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/infrastructure-assets.ts:1713-1745`.
- **Why:** `COLD_STORE_FLOOD_PROTECTION_FACTOR = 0.5` means a sandbagged cold store takes `exposure * 0.5`, and
  the same code sets `stormDamagePct` and a flood stamp. "Protection" is partial and is consumed that night.
- **Exact fix:** if sandbags are meant to protect, apply a full exemption for protected cold stores; otherwise
  label the result as partial mitigation in the tool description.
- **Positive regression:** a protected cold store loses no condition.
- **Negative regression:** an unprotected one still loses the full cold-store exposure.
- **Re-verified:** `src/farmbench/engine/infrastructure-assets.ts:1722-1745`, constants at `:130-131` (source-verified): `protectedPct = round(exposurePct * (1 - 0.5))`, and the structure is charged that amount and stamped with the event id.
- **Fix assessment:** Valid. The "label it partial" branch is the lower-risk option; a full exemption must also decide whether the sandbag is consumed.

## F6 — [Medium] Cold-store risk is not observable

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/observe.ts:2265-2273,2351-2354`.
- **Why:** structures expose `floodProtected` but not `coldStore`, and `get_incident_status` lists incidents but
  not which assets are cold stores. The agent cannot decide what to sandbag.
- **Exact fix:** add `coldStore` to the structure observation and an at-risk asset list to the incident status.
- **Positive regression:** the agent can identify a cold store before a flood.
- **Negative regression:** no extra field for non-cold structures.
- **Re-verified:** `src/farmbench/engine/observe.ts:2265-2273` (structures expose condition, resale, `stormDamagePct`, `floodProtected`, `cause` but not `coldStore`) and `:2342-2354` (incidents + protection counts only) (source-verified).

## F7 — [Low] Neglected incidents stop costing after four postings

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/emergency-response.ts:162,595-609`.
- **Why:** `MAX_UNMITIGATED_LOSSES = 4` caps postings, and each loss is reduced by up to 75% of the containment
  fraction. A fully ignored flood therefore has a bounded loss rather than an escalating one.
- **Exact fix:** if neglect should compound, remove the cap or raise `lossPerDay` per escalation; otherwise
  document the cap.
- **Positive regression:** an ignored incident costs more than a contained one over a long event.
- **Negative regression:** a contained incident still pays nothing.
- **Re-verified:** `src/farmbench/engine/emergency-response.ts:162` (`MAX_UNMITIGATED_LOSSES = 4`), `:595-609`, `:606-608` (containment reduces the loss by up to 75%) (source-verified).

## F8 — [Low] High-severity flood magnitude is compressed by the 15% damage clamp

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/infrastructure-assets.ts:1652-1657`;
  `src/farmbench/engine/events-breadth.ts:26`.
- **Why:** severity is `0.65..1.25` but damage is `min(15, severity*15)`, so any severity at or above 1 yields the same 15%.
- **Exact fix:** widen the band or scale from a lower base so magnitude remains distinguishable.
- **Positive regression:** a high-magnitude flood damages more than a low one.
- **Negative regression:** the 15% maximum still holds.
- **Re-verified:** `src/farmbench/engine/infrastructure-assets.ts:1652-1657` and `src/farmbench/engine/events-breadth.ts:26` (source-verified): `min(15, severity*15)` with severity in `0.65..1.25`; every severity at/above 1 rounds to 15%.
- **Fix assessment:** Valid but interacts with F1: if the budget becomes per-night, keep the per-event cumulative budget at 15 (+runoff) so widening the band cannot inflate total damage.

## New findings (enhancement pass)

### N1. Targeted flood protection is free during a flood while the playbook action costs 2,500c

- **Severity:** Low
- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry/infrastructure.ts:817-871`; `src/farmbench/engine/emergency-response.ts:442`, `:468-484`.
- **What happens:** `protect_flood_assets` charges `SANDBAGGING_COST_CENTS` only when there is no flood window and `payForSandbags` is set; during an active flood it is free. The incident `sandbag` action costs 2,500c for the same one-night protection. Two prices for one mitigation, and the free path has no cash check because it posts nothing.
- **Fix:** Give both paths one price authority (either both free during an event or both charged) and route both through `protectAssetsFromFlood`.
- **Positive regression:** the same protection costs the same whether requested through the incident or the targeted tool.
- **Negative regression:** outside a flood the targeted tool still requires the explicit 25,000c sandbagging payment.

## Enhancement pass summary

| ID | Original severity | Disposition |
|---|---|---|
| F1 | High | Confirmed |
| F2 | High | Corrected (action marks every structure; dead output) |
| F3 | Medium | Confirmed |
| F4 | Medium | Confirmed |
| F5 | Medium | Confirmed |
| F6 | Medium | Confirmed |
| F7 | Low | Confirmed |
| F8 | Low | Confirmed |
| N1 | Low | New - inconsistent price for flood protection |

Counts: confirmed 7, corrected 1, invalidated 0, new 1. Overall verdict unchanged: Partially functional.

<!-- closure-pass:start -->
## Closure pass

| Finding | Severity | Disposition | Evidence / canonical |
| --- | --- | --- | --- |
| F1 | High | BY-DESIGN `src/farmbench/engine/infrastructure-assets.ts:1636-1640` | The one-shot event key and single-night protection consumption are documented design ("per-event budget rather than a per-night stack"); the Night caller passes one flood event id (`src/farmbench/engine/events.ts:1206-1225`). |
| F2 | High | OPEN | `check_cold_chain` still stamps `coldStore: true` on every structure (`src/farmbench/engine/emergency-response.ts:270-278`) and `coldStoreDamagedIds` is still unconsumed (`src/farmbench/engine/infrastructure-assets.ts:1649`, `:1834`). |
| F3 | Medium | OPEN | `move_machinery`/`sandbag` still protect every machine/structure farm-wide (`src/farmbench/engine/emergency-response.ts:250-269`). |
| F4 | Medium | OPEN | `major_flood` still has no `liveTrigger` and reports `unmodelled` (`src/farmbench/engine/calibrated-weather.ts:332-341`, `:417-425`); the catalog flood event remains separate (`src/farmbench/catalog/data/events/events.json:49-57`). |
| F5 | Medium | BY-DESIGN `src/farmbench/engine/infrastructure-assets.ts:130-131` | Cold-store protection is deliberately partial (`COLD_STORE_FLOOD_PROTECTION_FACTOR = 0.5` applied at `:1722-1725`); the `protect_flood_assets` description overstates full protection. |
| F6 | Medium | OPEN | Structures still expose no `coldStore` and incident status no at-risk asset list (`src/farmbench/engine/observe.ts:2265-2273`, `:2342-2354`). |
| F7 | Low | DEFERRED product decision on neglect escalation | `MAX_UNMITIGATED_LOSSES = 4` caps postings and containment cuts loss by up to 75% (`src/farmbench/engine/emergency-response.ts:162`, `:595-609`); whether neglect compounds is a design choice. |
| F8 | Low | BY-DESIGN `src/farmbench/engine/infrastructure-assets.ts:121-125` | `MAX_FLOOD_EXPOSURE_DAMAGE_PCT = 15` is the published per-event budget; severity at/above 1 saturates it (`src/farmbench/engine/events-breadth.ts:26`). |
| N1 | Low | OPEN | During a flood window `protect_flood_assets` charges nothing (`src/farmbench/tools/registry/infrastructure.ts:817-871`) while the incident `sandbag` action costs 2,500c (`src/farmbench/engine/emergency-response.ts:442`). |
<!-- closure-pass:end -->
