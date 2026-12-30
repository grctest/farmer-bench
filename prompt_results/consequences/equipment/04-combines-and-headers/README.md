# Consequence audit — combines and headers

Static, source-first audit of `prompts/consequences/equipment/04-combines-and-headers.md`
against the current tree on 2026-12-28.

## Scope

Primary assets (opening ids are both `machineId` and `equipmentId`):

- `combine_class7` — used class 7 combine (4 ac/h, 32 L/h, 350 bu tank), opening condition 60, 4,100 h.
- `combine_class9` — class 9 combine (7 ac/h, 45 L/h, 420 bu tank, T2), catalog purchase only.
- `grain_header_20ft` — 6.1 m, 8 kph, `crop_scope` soybean/winter_wheat/oats/barley/canola/dry_bean.
- `corn_header_8row` — 6.1 m, 8 kph, `crop_scope` corn/corn_early/sorghum/sunflower.

Trucks, bins, dryer, fields, workers and markets are treated as coupling paths only.
Purchased headers receive a generated `machineId` and keep the catalog `equipmentId`;
`isHeaderMachine` keys on the `equipmentId` fragment `header`.

## Run identity (standard defaults unless stated)

| Knob | Value |
|---|---|
| Seed | 1 (repeat seeds 2 and 3) |
| Ruleset | `standard` |
| Opening scenario | canonical `standard` (`buildStartingState`) |
| Observability / detail | `full` / livestock detail `herd` |
| Perturbation | `baseline` |
| Difficulty | `standard` |
| Stance | `pragmatist` |
| Horizon | 365 days; 730 days for stored-lot/year memory; `realism_v1` for zoned harvest |
| Runtime probe | **not performed** — no fixed-seed dispatcher probe was explicitly authorized |

## Evidence classes used

- `source-verified` — read from current `src/` and `lat.md/` in this pass.
- `committed-artifact` — JSON catalog rows and committed test files inspected read-only.
- `historical` — prior report contents only; not used as current proof.
- `runtime-probed` — **none** (prompt forbids runtime probing absent explicit authorization).

## Verdict

**Partially functional** (static, source-verified).

- **Technical result — Partially functional.** The harvest/header configuration, combine
  settings loss and cracked-grain dockage, header-mismatch refusal/override path,
  grain-tank full gate and `unload_grain`, wear, breakdown/header breakage, rock
  ingestion, downtime, repair/shop, winter lay-up, fire and spill settlement, ledger
  and NAV paths are present and wired to live callers. Open gaps: the rock-trap
  engagement seam has no live writer (F-01); the grain-path cleanout seam has no
  live caller (F-02); calibration overdue has no pre-harvest observation alert
  (F-03); a configured-but-unnamed header is not worn (F-04).
- **Economic result — Not re-probed.** No fixed-seed dispatcher probe was run, so
  exact lot values, cash, ledgers and NAV for a full season are unverified at
  runtime. All economics below are source-derived bounds and formulas.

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

## Caveats

- No tests, lint, typecheck, `lat check`, full checks or providers were run.
- `postHarvestLedger`, `applyCombineLoss`, `applyCalibrationConsequences`,
  `rollMachineFireIgnition`, `settleMachineFireLoss` and `settleMachineSpills` are
  module-internal (unexported) helpers; they are reachable through
  `applyHarvestCompletion` / `createMachinerySystem`. Export status is not treated
  as a defect.
- Historical `prompt_results/` were used only as leads; findings were re-derived
  from current source.
