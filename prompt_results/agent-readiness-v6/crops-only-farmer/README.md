# Crops-only farmer - readiness audit

**Overall verdict: Partially functional**

- **Technical support:** the crop loop is the best-supported path in the engine - input acquisition with delivery ETA, proposal -> activation -> scheduler -> completion, harvest grading/moisture/drying/storage, spot/elevator/contract outlets, zone fan-out, and Night settlement invariants all have live owners. Zone truth is no longer realism-only: every opening field carries zones + `gridRef` via `src/farmbench/engine/scenario.ts#attachRealismZonesToField` (line 414, called at 740), so `gridTickEnabled` is true in standard runs.
- **Economic result:** **not established**. No fixed-seed crops-only margin; the mixed reference driver is unprofitable on all three published seeds.

Context: `realism_v1`, opening `standard`, 365 days. No dispatcher probe was authorized - runtime behavior is **not re-probed**.

## Stages

| # | Stage | Document | Verdict |
|---|---|---|---|
| 1 | Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Fully functional |
| 2 | Acquisition | [stage-2-acquisition.md](stage-2-acquisition.md) | Fully functional |
| 3 | Work orders | [stage-3-work-orders.md](stage-3-work-orders.md) | Fully functional |
| 4 | Tending | [stage-4-tending.md](stage-4-tending.md) | Fully functional |
| 5 | Harvest and storage | [stage-5-harvest-storage.md](stage-5-harvest-storage.md) | Fully functional |
| 6 | Marketing | [stage-6-marketing.md](stage-6-marketing.md) | Partially functional |
| 7 | Profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable |

- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
