# `winter_wheat` — cross-stage summary index

Evidence class for every row: `source-verified` (no runtime probe). Gate keys: **E**xposed, **R**eachable, e**X**ecuted, **E**ffective, **O**bservable, **S**ettled, **P**repeatable/economical.

| Stage | Doc | E | R | X | F | O | S | P | Verdict / findings |
|---|---|---|---|---|---|---|---|---|---|
| 1 Identity | [stage-01](stage-01-identity.md) | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | Fully functional; WW-05 (Low) |
| 2 Site/soil | [stage-02](stage-02-site-soil.md) | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | Fully functional |
| 3 Nutrition | [stage-03](stage-03-nutrition.md) | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | Fully functional |
| 4 Weather/vernalization | [stage-04](stage-04-weather.md) | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | Fully functional (gate resolved) |
| 5 Management | [stage-05](stage-05-management.md) | ✓ | ✓ | ✓ | ~ | ✓ | ✓ | ✗ | Partially functional; WW-02 (High) |
| 6 Planting calendar | [stage-06](stage-06-planting.md) | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✗ | Partially functional; WW-01 (Critical) |
| 7 Growth/monitoring | [stage-07](stage-07-growth.md) | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | Fully functional observation |
| 8 Harvest timing | [stage-08](stage-08-harvest-timing.md) | ✓ | ✗ | ✗ | ✗ | ✓ | ✗ | ✗ | Not functional in 365-day horizon; WW-01 |
| 9 Harvest execution | [stage-09](stage-09-harvest-execution.md) | ✓ | ✗ | ✗ | ✗ | ✓ | ✗ | ✗ | Partial; WW-01, WW-04 (Medium) |
| 10 Sale economics | [stage-10](stage-10-sale-economics.md) | ✓ | ✗ | ✗ | ✗ | ✓ | ✗ | ✗ | Partial; no reachable lot in horizon |
| 11 Storage | [stage-11](stage-11-storage.md) | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✗ | Machinery functional; no reachable lot |
| 12 Unsellable/failed | [stage-12](stage-12-unsellable.md) | ✓ | ✓ | ✓ | ~ | ✓ | ✓ | ✗ | Partial; WW-03 (High), WW-04 (Medium) |
| 13 Profit/invariants | [stage-13](stage-13-profit.md) | ✓ | ✗ | ✗ | ✗ | ✓ | ~ | ✗ | Not verifiable / not viable in 365-day horizon |

Legend: ✓ pass, ~ partial, ✗ fail/not reachable. The harvest-side gates fail because the crop's `year_offset: 1` window is outside the 365-day scored horizon (WW-01) — a source-derived impossibility, not a runtime observation.
