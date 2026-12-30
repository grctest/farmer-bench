# Gate: Reachable

**Verdict: Fail — the qualified cutter is not reachable.**

- `SPECIALTY_FOR_OPERATION` has no `cut_flowers` key; the flower harvest books
  `operation: 'harvest'`, mapped to `machine_operator`.
- `operatorQualifiedForOperation` therefore refuses a `flower_cutter`-seamed
  worker and admits a `machine_operator` for the same order.
- `HAND_HARVEST_LABOUR.cut_flowers` (crew 4, 12 h/ac, 48,000c/ac) is reachable
  and brands the harvest as a hand-cut, but the crew specialisation is not part
  of that binding.
- The `flower_cutter` implement (`catalog/data/equipment.json` id `flower_cutter`
  with `crop_scope: ["cut_flowers","sunflower_flowers"]`) is reachable through
  `machineCapabilityVerdict`.

Fix: see FCC-01 in
[findings-and-fixes.md](findings-and-fixes.md) and
[stage-02-qualification-flower-cut.md](stage-02-qualification-flower-cut.md).

Evidence: source-verified.

