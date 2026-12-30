# Stage index — sorghum entity audit

Each stage document contains an evidence matrix with the exact source symbol, public
tool/handler trace, persisted state, observation, ledger/NAV and invariant notes.

| Stage | Document | Verdict |
|---|---|---|
| 1 Identity, catalog and discovery | [stage-01-identity.md](stage-01-identity.md) | fully functional |
| 2 Site and soil: best and worst ground | [stage-02-site-soil.md](stage-02-site-soil.md) | fully functional |
| 3 Nutrition: good and bad | [stage-03-nutrition.md](stage-03-nutrition.md) | partially functional (F-05) |
| 4 Weather and climate: good and bad | [stage-04-weather.md](stage-04-weather.md) | fully functional |
| 5 Management practices: best and worst | [stage-05-management.md](stage-05-management.md) | fully functional |
| 6 Planting calendar: right, too early, too late | [stage-06-planting.md](stage-06-planting.md) | partially functional (F-06, F-07) |
| 7 Growth and monitoring | [stage-07-growth.md](stage-07-growth.md) | fully functional |
| 8 Harvest timing: right, too early, too late | [stage-08-harvest-timing.md](stage-08-harvest-timing.md) | partially functional (F-04) |
| 9 Harvest execution and quality grading | [stage-09-harvest-execution.md](stage-09-harvest-execution.md) | fully functional |
| 10 Sale economics by quality grade | [stage-10-sale.md](stage-10-sale.md) | partially functional (F-02) |
| 11 Storage: ideal conditions, rot by condition, spoilage-to-price | [stage-11-storage.md](stage-11-storage.md) | fully functional |
| 12 Unsellable and failed output | [stage-12-unsellable.md](stage-12-unsellable.md) | partially functional (F-01, F-03) |
| 13 Profit, invariants and repeatability | [stage-13-profit.md](stage-13-profit.md) | partially functional (not runtime-verified) |

See [findings-and-fixes.md](findings-and-fixes.md) for all eight findings, exact fixes and
positive/negative regression scenarios. See [verification.md](verification.md) for the
evidence protocol and anchor resolution table.
