# Gate 10 — Repeatable and economical

**Gate verdict: PARTIAL.** The planting loop terminates and guards fail closed;
the economics leak through cancellation, the dominated specialist planter and
the shared service full-heal.

## Repeatability (source-derived)

- Orders terminate at 100% coverage; completion releases machine/operator;
  `cropStand` is created once per plant and blocks a second plant unless it is a
  failed stand with `replant: true` (`FIELD_OCCUPIED` otherwise).
- Guard paths fail closed without partial writes: unknown crop/field/variety,
  seed shortage, cold seedbed zero yield, frost without override, untrafficable
  field without override, plant-back residue, rotation rejection, tender
  cleanout, plate/meter mismatch, T2/T3 qualification, laid-up/grounded/cold/dry
  machine.
- No unbounded loop was found in the planting or settlement path.

## Economics

| Item | Effect | Source |
|---|---|---|
| Opening planter | `planter_8row` condition 65, no calibration stamp → first planting takes 12% population loss and emergence penalty until calibrated | `equipment.json#starting_fleet`; crop-completion |
| Calibration | 1 worker hour; owner hours unpriced | [[src/farmbench/tools/registry/machinery-logistics.ts#calibrateToolEntry]] |
| 16-row versus 8-row | 9 vs 5 ac/h, 4,500 vs 2,800 kg stamped weight (more compaction), T2 lead 21 days | catalog |
| Potato planter | 3 ac/h, 150 hp, 28-day lead, scope `potato`; the 8-row (5 ac/h, 75 hp) can plant potato too | catalog; machine-capability |
| Cancellation | Seed cost and consumed inventory are not reversed | [[src/farmbench/tools/registry/scheduler.ts]] |
| Service | Full condition restore at `2% value + 12,000c` every ~50 field hours | machinery-system |

Support cost is listed separately from the economic result. The economic result
is mixed: calibration is cheap and positive; the specialist planter and the
cancellation asymmetry are negative.

## Evidence

Source-verified. Second-season execution: **not re-probed**.
