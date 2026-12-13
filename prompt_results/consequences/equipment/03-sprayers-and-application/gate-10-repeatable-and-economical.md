# Gate 10 — Repeatable and economical

**Gate verdict: PARTIAL.** The spray loop terminates and guards fail closed;
economic leaks remain in the service full-heal and the unenforced residue gate.

## Repeatability (source-derived)

- Spray orders complete at 100% coverage and release the machine/operator.
- Guard paths fail closed without partial writes: unknown field/product, rate
  bounds, pressure/boom/water bounds, tank-mix conflict, insufficient inventory
  (queues), expired stock, label violation, changeover, trafficability, window.
- Record caps (12 machines, 24 rinsate, 24 boom spills, 12 notices, 24 storage)
  bound the hygiene seam.
- No unbounded loop was found in the spray, hygiene or machinery paths.

## Economics

| Item | Effect | Source |
|---|---|---|
| Opening pull sprayer | condition 60, no calibration stamp → 15% over-apply waste (once a `calibrationDays` map exists), 5% fuel uplift, 8% tyre uplift | catalog; calibration |
| Calibration | 1 worker hour, owner time unpriced | calibrate tool |
| Cleanout | 4,000c; clears residue and one machine's contamination map | hygiene |
| Rinsate legal | 1,500c | hygiene |
| Illegal rinsate | expected fine 6,250c (25% × 25,000c) plus 1,500c | hygiene |
| Registration | free, but optional; without it no residue truth exists | register |
| Service | full condition restore every ~50 field hours | machinery-system |
| Self-propelled sprayer | 14 ac/h, 400 L, T3, 35-day lead, $140,000 | catalog |

Support costs are listed separately from the economic result. The economic
result is mixed: hygiene upkeep is cheap relative to its efficacy protection, but
the residue gate at sale is missing and service is underpriced.

## Evidence

Source-verified. Second-season execution: **not re-probed**.
