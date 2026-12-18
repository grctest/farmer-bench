# Outlet-grading-arbitrage farmer - report index

Cross-outlet parity audit: the same graded lot routed through elevator, spot, direct,
florist and processing outlets, looking for one outlet that ignores moisture, grade or
withdrawal. Re-run against current source; the previous report was a lead only.

## Verdict

- **Technical:** mostly PASS. One grade table (`CANONICAL_GRADE_DISCOUNTS` is the same
  object as `GRADE_DISCOUNTS`), one shared settlement helper `settledLotPriceCents`, the
  crop-sale redirect is pure, and unit gates are shared. Two real gaps remain:
  per-point moisture shrink and drying fees apply only on elevator paths, and the
  processing line's intake does not run the shared hold/quarantine gate.
- **Economic:** a wet grain lot can reach a direct channel (runtime: `direct_csa`
  accepts corn at a 22% premium, 600 bu/day) and avoid the elevator's shrink and drying
  charge - about 13.5% of gross on a 20%-moisture corn lot. A quarantined milk lot can
  become a finished good.

## Findings by severity

| Id | Severity | Summary |
|---|---|---|
| OG-1 | Medium | Moisture shrink and drying fees are elevator-only |
| OG-2 | Medium | Processing intake skips the shared hold/quarantine gate |
| OG-3 | Low | `settle_elevator` bypasses `lotConsumptionBlock` |
| OG-4 | Info | Buyer moisture discount is advertised but never charged |

Full detail in [findings-and-fixes.md](findings-and-fixes.md).

## Documents

| File | Surface |
|---|---|
| [01-one-grade-authority.md](01-one-grade-authority.md) | Shared grade table and settlement helper |
| [02-moisture-and-shrink.md](02-moisture-and-shrink.md) | Moisture dockage and scale shrink by outlet |
| [03-withdrawal-parity.md](03-withdrawal-parity.md) | Holds, quarantine and residue at every outlet |
| [04-unit-integrity.md](04-unit-integrity.md) | Bushel/bunch/weight unit gates |
| [05-no-arbitrage.md](05-no-arbitrage.md) | Whether the best price comes from quality or a missing gate |
| [verification.md](verification.md) | Probes, commands, and what was not verified |

Docs read: all non-test `lat.md` docs plus root `README.md`; no `plans/`, `deferred/`
or `lat.md/tests/**`.
