# Stage 3 — Per-zone GDD, maturity and repeat-cut parity

**Verdict for this stage: Partially functional (source-verified).**
Per-zone GDD and a persisted per-zone cut counter exist and increment correctly.
The prompt's "all zones advance together, or an explicitly documented skip"
parity rule is **not** implemented or documented (FFZ-05), and the fan-out
mechanism relies on independent per-zone counters instead.

## What is verified

| Check | Result | Evidence |
|---|---|---|
| Flower GDD targets/base temperatures exist and match the catalog | pass | `src/farmbench/engine/crop-zones.ts#ZONE_GDD_TARGETS` (line 136): `cut_flowers: 650`, `sunflower_flowers: 720`; `#ZONE_GDD_BASE_C` (line 157): `5` and `6.7`; catalog `gdd.to_maturity_c_days` / `gdd.base_c` match |
| Each zone advances its own Celsius GDD | pass | `#advanceZoneTick` (line 708) and `#advanceAllZones` (line 903), called from `src/farmbench/engine/agronomy.ts` line ~2156; flower stand stage is held at `flowering` by `src/farmbench/engine/phenology.ts#stageForStandGdd` (line 652) |
| `isZoneMature` / harvest readiness for flowers | pass | `#isZoneHarvestReady` (line 961) delegates to `src/farmbench/engine/phenology.ts#flowerStandHarvestReady` (line 406) → `flowerHarvestReady`: stage `flowering`, `cutsThisYear < expectedCutsPerYear`, inside a catalog cut window (`flower-contract.ts#flowerHarvestReady`, line 155) |
| Remaining-season GDD helper | pass | `crop-zones.ts#remainingSeasonGdd` (line 1010) |
| Per-zone cut counter persists and increments | pass | `advanceCropStandTick` keeps `cropStand.flowerCutting`; `harvestZone` increments `cutsThisYear` on non-final cut and returns the zone to `fallow` on the final cut (`crop-zones.ts` lines 1560–1600); invariant bounds `cutsThisYear` 0..`expectedCutsPerYear` (`invariants-advanced-systems.ts#flowerCutLedgerError`, line 352) |
| Replay guard for the cut-cycle year rollover | pass | `crop-zones.ts#assertFlowerCutRolloverReplay` (line 1218) |
| Cross-zone four-cut parity | **gap** | No helper, invariant, notice or doc enforces that all zones advance together; zones are independent counters. `planHarvestFanout` skips unready zones with a per-zone `ZONE_NOT_MATURE` line, not a documented parity contract |

## Evidence matrix

| Gate | Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|---|
| Per-zone GDD | agronomy tick | yes | `advanceZoneTick` every phase | zone stage reaches `flowering` | zone stage in `get_zone_detail` | n/a | yes (resets per cut, year) |
| Per-zone cut counter | harvest work order / alert | yes | `harvestZone` increments | next cut allowed until 4 | only `FLOWER_CUT_STATUS` alert `cutCount`; not in status tools (FFZ-04) | yes via lot + labour | yes |

## Trace

- Tick: `src/farmbench/engine/agronomy.ts` ~line 2137 (`advanceAllZones`) → `advanceZoneTick` → `advanceCropStandTick` (`phenology.ts`, uses `stageForStandGdd` flower hold).
- Harvest gate: `isZoneHarvestReady` → `flowerStandHarvestReady` → `flowerHarvestReady` (stage + counter + window).
- Counter mutation: `harvestZone` sets `flowerCutting.cutsThisYear + 1` on non-final cut; final cut clears the stand.
- Persisted: `field.zones[i].cropStand.flowerCutting`.
- Invariant: `flowerCutLedgerError` for every zone stand.
- Evidence class: source-verified.

## Parity analysis (FFZ-05)

The three "defining constraints" are about mechanism parity, not lock-step zones:
each zone runs the same GDD/counter logic as any other zone and as the
whole-field path. That parity holds (`advanceZoneTick`, `harvestZone` and
`flowerStandHarvestReady` are the single shared authorities). What is missing is
an **explicit** parity rule of the form "all zones advance together, or the skip
is documented": a zone may be cut 4 times while a neighbour zone is cut 0 times,
with no notice and no invariant. See `findings-and-fixes.md` FFZ-05.
