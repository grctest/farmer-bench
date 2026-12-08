# TMR mixer findings and fixes

No Critical finding was established from source.

---

## TMR-H1 - Mixing grants the dairy top-dress without feeding the ration, and feeding grants it again

- **Severity**: High
- **Location**: `src/farmbench/tools/registry/inputs.ts:1141-1155` (`mix_tmr` target-herd block stamping `fedTMRUntilDay`/`fedTMRUntilYear`); `src/farmbench/tools/livestock/registry-livestock.ts:912-974` (feed path stamps the same fields); `src/farmbench/engine/livestock-tick-helpers.ts:527-532` (1.1x milk multiplier while stamped)
- **What the prompt claims**: stage 9 requires the ration loop to be load-bearing, with milk responding to the ration actually fed.
- **What current source does**: `mix_tmr` creates a `tmr-ration` lot in inventory **and** stamps the target dairy herd's `fedTMRUntilDay` for 7 days. Feeding that lot later stamps it again. The herd receives the 1.1x milk multiplier without consuming the ration, can receive it twice, and keeps it even if the lot is sold.
- **Precision correction (enhancement pass, source-verified)**: the multiplier is a single boolean window (`fedTMRUntilYear/Day >= clock`, `livestock-tick-helpers.ts:527-532`), so it is not literally doubled; the defect is that the 7-day window is granted at mix time without feeding and then refreshed at feed time, while the ration lot remains an unconsumed asset. The original "twice" wording should be read as two grants of the window, not a 1.21x stack.
- **Why it matters**: it is an economic exploit that inflates milk yield and the wagon's apparent return; it also decouples the multiplier from the feed cost the rest of the ration model enforces.
- **Exact fix**: remove the `fedTMRUntilDay`/`fedTMRUntilYear` write from `mix_tmr`; let only the feed path (`registry-livestock.ts` `fedTMR` block) stamp it when the ration lot is actually consumed. Optionally gate the multiplier on a persisted `lastFedRationLotId`.
- **Positive regression scenario**: mixing alone leaves the herd's milk multiplier unchanged; feeding the lot raises it for 7 days exactly once.
- **Negative regression scenario**: feeding a stale or non-TMR lot does not raise it.

---

## TMR-M1 - No catalog fuel tank; hardcoded 100 L default

- **Severity**: Medium
- **Location**: `src/farmbench/tools/registry/inputs.ts:127` (`TMR_DEFAULT_TANK_CAPACITY_L = 100`); `equipment.json` (`fuel_capacity_l: null`)
- **What the prompt claims**: stage 5 expects a capacity buffer and a refuel path; the prompt notes list "tmr-tank" as a remaining Medium caveat.
- **What current source does**: the wagon has no catalog tank, so mixing uses a 100 L default; `refuel` can fill a tank that was never stamped at purchase.
- **Why it matters**: the fuel buffer is a hidden constant rather than a catalog truth, and it can disagree with what `get_machinery_status` shows (undefined tank).
- **Exact fix**: add `fuel_capacity_l` to the `tmr_mixer` catalog row and remove the default, or stamp `fuelCapacityL`/`fuelTankL` at purchase from a published constant.
- **Positive regression scenario**: the wagon shows a real tank in status and refuels to it.
- **Negative regression scenario**: an overfill is refused with `TANK_OVERFILL`.

---

## TMR-M2 - No batch capacity limit

- **Severity**: Medium
- **Location**: `src/farmbench/tools/registry/inputs.ts` `mix_tmr` (no max `totalKg`)
- **What the prompt claims**: stage 5 expects batch capacity to bound the wagon.
- **What current source does**: the mixer accepts any total kg limited only by available feed lots.
- **Why it matters**: one mixing event can process an unbounded batch, so mixing hours and output scale freely without a capacity constraint.
- **Exact fix**: add a published `TMR_BATCH_CAPACITY_KG` and refuse `totalKg` above it with `BATCH_CAPACITY_EXCEEDED`.
- **Positive regression scenario**: an oversized batch is refused with a specific code.
- **Negative regression scenario**: a normal batch proceeds.

---

## TMR-M3 - Feed buffers are read from lots, not through `storageCapacityAvailable`

- **Severity**: Medium
- **Location**: `src/farmbench/tools/registry/inputs.ts:698-740`
- **What the prompt claims**: stage 5 asks for per-component feed buffers through `storageCapacityAvailable`.
- **What current source does**: the handler checks each lot's product class, unit and quantity directly; `storageCapacityAvailable` is not called in the mixing path.
- **Re-verified (enhancement pass)**: `storageCapacityAvailable` is not imported in `inputs.ts`, and the produced `tmr-ration` lot is appended to inventory unconditionally (`inputs.ts:1159`). Source-verified.
- **Why it matters**: the mixing path does not share the storage-capacity authority the rest of the farm uses, so a component can be drawn from a lot without the storage gate.
- **Exact fix**: route component availability through `storageCapacityAvailable` (or a shared `feedAvailableKg` helper) before consuming the lot.
- **Improved fix**: the original fix is the wrong target for the real gap - consuming feed that is already in a lot does not need free inbound capacity, and gating it would refuse mixing whenever the farm is full. Gate the **output** instead: check `storageCapacityAvailable(storedQuantityInStructure(ration storage), capacity)` before appending the `tmr-ration` lot at `inputs.ts:1159`, returning `INSUFFICIENT_STORAGE` with `enablingTool: 'sell_product'`/storage expansion. Regression scenarios: a full feed store refuses the mix cleanly (no feed consumed, no fuel posted), while a normal store mixes as today; drawing input lots is not blocked by unrelated full storage.
- **Positive regression scenario**: a component whose storage is unavailable is refused.
- **Negative regression scenario**: an available component is consumed as before.

---

## TMR-L1 - Catalog capability `construct` does not describe the real mixing action

- **Severity**: Low
- **Location**: `equipment.json` (`capabilities: ["construct"]`); `src/farmbench/engine/scheduler/capacity.ts:301-315` (comment names the TMR wagon as yard-construction); `src/farmbench/tools/registry/inputs.ts:606` (`mix_tmr`)
- **What the prompt claims**: the wagon is a `construct`-capable specialist (stage 1/2).
- **What current source does**: the real action is `mix_tmr` in domain `inputs`; `construct` is the generic structure/loader operation and the wagon is excluded from field capacity.
- **Why it matters**: an agent reading the catalog is misdirected; this is prompt/catalog drift, not a dead capability.
- **Exact fix**: add a `mix_tmr` capability to the catalog row (or a `mixer` kind) and update the capacity comment.
- **Positive regression scenario**: the catalog advertises the action the handler implements.
- **Negative regression scenario**: the wagon is still excluded from field-work capacity.

## Enhancement pass summary

| ID | Disposition |
|---|---|
| TMR-H1 | Confirmed (High) - `inputs.ts:1141-1155`; `registry-livestock.ts:912-974`; `livestock-tick-helpers.ts:527-532`; wording corrected (window granted twice, multiplier not stacked) |
| TMR-M1 | Confirmed (Medium) - `inputs.ts:127`, `:986`, `:1072`; `equipment.json:928`, `:942` |
| TMR-M2 | Confirmed (Medium) - no max `totalKg`; hours scale at `inputs.ts:955-958` |
| TMR-M3 | Confirmed (Medium) - `storageCapacityAvailable` unused; original fix retargeted to the output lot at `inputs.ts:1159` |
| TMR-L1 | Confirmed (Low) - `equipment.json:935`; `scheduler/capacity.ts:301-315`; `mix_tmr` `inputs.ts:606` |
| New | None established from source |

Counts: confirmed 5, corrected 0, invalidated 0, new 0 (two fixes improved:
TMR-H1 wording, TMR-M3 target). Runtime not re-probed; economic viability not
established.
