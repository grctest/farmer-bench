# Consequence audit — tractors and drawbar implements

Source-first audit of the six named assets (`utility_tractor_75`,
`row_crop_tractor_150`, `row_crop_tractor_300`, `chisel_plow_12ft`,
`field_cultivator_15ft`, `subsoiler`) and the shared machinery, shop,
scheduler, soil, valuation and ledger paths they couple to. Written
2026-12-28 against the current `src/` tree and `lat.md/` docs.

## Run identity

Default audit identity used for every evidence item in this report:

| Field | Value |
|---|---|
| seed | `1` (repeats `2`, `3`) |
| ruleset | `standard` |
| observability | `full` |
| livestock detail | `herd` |
| perturbation | `baseline` |
| difficulty | `standard` |
| stance | `pragmatist` |
| horizon | 365 days; 730 days for year-boundary claims |
| `realism_v1` | only where its extra seams matter (not required for these gates) |

## Evidence classes

- **source-verified** — read directly from current `src/...` symbols and callers in this pass (the dominant class here).
- **committed-artifact** — read from committed data (`src/farmbench/catalog/data/equipment.json`, `src/farmbench/tools/input-schema-fallbacks.json`).
- **runtime-probed** — none. A fixed-seed public-dispatcher probe was not authorized and was not run; no tests, lint, typecheck, `lat check`, full checks or providers were executed.
- **historical** — prior `prompt_results/` (the earlier placeholder static report) is treated as a lead only and is superseded by this file.

## Overall verdict

**Partially functional.**

- **Technical support: Partially functional.** The live path is real and deep — binding and capability gates, scheduler pause/resume, wear, service, calibration, cold exposure, lay-up, repair, parts, fire, spill, cleaning, auction/lien/lease sale gates, ledger and NAV all have live callers and persisted state. Two seams the prompt asks for are **not reachable through a public tool**:
  1. Machine fuel contamination: `stampMachineFuelQuality` / `fuelQualityUpliftPct` have **no production writer**; `refuel` only draws yard lots that pass `fuelLotExitGate` and never writes `fuelContaminationPct`.
  2. Custom-hire repair cover: `bookCustomHireReplacement` has no caller (`quoteRepairReplacementCover` is observable via shop alerts, but cannot be booked).
- **Economic result: Not verifiable.** No fixed-seed runtime probe was authorized in this pass, so every cost, condition gain and NAV delta below is a source-derived bound, not measured cash.
- **Verdict per gate**: 1 Partially functional · 2 Fully functional · 3 Fully functional · 4 Fully functional · 5 Fully functional · 6 Fully functional · 7 Partially functional · 8 Partially functional · 9 Fully functional · 10 Fully functional (source-derived).

## Per-asset coverage verdicts

Every asset has an explicit verdict for all eight required consequence dimensions. "Yes" means the chain exists and has a live caller; a qualifier names the gap.

| Asset (`equipmentId` / opening `machineId`) | Immediate damage | Delayed degradation | Propagation | Persistence | Observation | Paid recovery | Valuation / refusal | Settlement |
|---|---|---|---|---|---|---|---|---|
| `utility_tractor_75` | Yes (fuel dry/wear) | Yes (hours, wear, cold, service) | Yes (pairs with any mountable implement; transport op) | Yes (engine hours, grad, service clocks) | Yes (status, reserve, gelling, cold, service due) | Yes (refuel, service, calibrate `tyres`, repair, lay-up) | Yes (sale/auction/lien/lease; buyer sees condition) | Yes (one ledger post per action) |
| `row_crop_tractor_150` | Yes | Yes | Yes (power unit for all 150 hp mounts) | Yes | Yes | Yes | Yes | Yes |
| `row_crop_tractor_300` | Yes (after delivery) | Yes | Yes (high-draft) | Yes | Yes (lead-time / qualification disclosures) | Yes | Yes (no phantom value before delivery) | Yes |
| `chisel_plow_12ft` | Yes (till pass compaction/seedbed) | Yes (residue, compaction, depth-gauge penalty) | Yes (consumes shared tractor + crew; blocks till orders) | Yes (`compaction`, `deepCompaction`, `residueKgHa`, `lastTillage*`) | Yes (status + field observations) | Yes (clean, calibrate `cultivator_depth`, repair) | Yes (resale + hygiene) | Yes |
| `field_cultivator_15ft` | Yes | Yes | Yes | Yes | Yes | Yes | Yes | Yes |
| `subsoiler` | Yes (after purchase, mount + 150 hp) | Yes (`deep_till` deep compaction / rooting depth) | Yes | Yes | Yes | Yes (clean, calibrate, repair) | Yes | Yes |

## Report contents

- [gate-01-triggerable-and-reachable.md](gate-01-triggerable-and-reachable.md)
- [gate-02-immediate-and-stateful.md](gate-02-immediate-and-stateful.md)
- [gate-03-progressive-and-bounded.md](gate-03-progressive-and-bounded.md)
- [gate-04-propagating.md](gate-04-propagating.md)
- [gate-05-persistent.md](gate-05-persistent.md)
- [gate-06-observable-and-actionable.md](gate-06-observable-and-actionable.md)
- [gate-07-recoverable-at-real-cost.md](gate-07-recoverable-at-real-cost.md)
- [gate-08-valued-and-refused-correctly.md](gate-08-valued-and-refused-correctly.md)
- [gate-09-settled-and-durable.md](gate-09-settled-and-durable.md)
- [gate-10-repeatable-and-economical.md](gate-10-repeatable-and-economical.md)
- [causal-chain-matrix.md](causal-chain-matrix.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Coverage caveats

- Opening fleet (`src/farmbench/engine/scenario.ts#buildStartingState`, artifact
  `src/farmbench/catalog/data/equipment.json`): `utility_tractor_75`
  (condition 65, 3200 h, resale 1.80 M cents), `row_crop_tractor_150`
  (condition 55, 5800 h, 3.80 M), `chisel_plow_12ft` (condition 60, 600 k),
  `field_cultivator_15ft` (condition 60, 600 k). `row_crop_tractor_300` and
  `subsoiler` are purchased (catalog lead 21 d / 7 d) and receive generated
  `machineId` values; `equipmentId` vs `machineId` are kept distinct throughout.
- No public tool authors a machine's `fuelContaminationPct`; the fuel-quality
  uplift is therefore dormant for these assets (see F-01). Wrong-grade **lot**
  purchase and sale are gated (`fuelLotExitGate`), so the "fuel contamination"
  branch of the audit is refuted at the machine level and verified at the lot
  level.
- `prompt_results/` prior report was a placeholder static anchor listing; it was
  fully overwritten and contributes no current claim. `prior/` and `probes/` did
  not exist in this folder and were not touched.
