# River surface right (`river_surface_right`) — current-source audit

## Verdicts

| Dimension | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — catalog-backed surface source, `WR-<fieldId>` right with acreage gate, deterministic drought cutoff, tariff, frost/burst/setback/drainage and ledger settlement are live; two medium gaps remain. |
| Economic viability | **Not verifiable** — no fixed-seed dispatcher probe authorized. |

## Frame / evidence labels

Seed **7**, ruleset `standard`, opening: one irrigable field with cash, no right, horizon 365 days / 1460 ticks. **source-verified** = direct `src/farmbench/**` read; **committed-artifact** = `lat.md/land-water.md`, `lat.md/catalog-domains.md`, README, CHANGELOG; **runtime-probed** = none; **historical** = prior reports. No dispatcher, `bun test`, check chain or live provider. Runtime **not re-probed**.

## Live authority (source-verified)

Catalog row `river_surface_right` (`catalog/data/water/water.json:16-25`): surface, 420 LPM, 80 ML/yr, 0.9 kWh/ML, 11¢/kWh, 75% reliability. Reliable flow 315 LPM (`catalog/water.ts#waterSourceReliableFlowLpm:49`). Surface drought availability `0` at severity ≥ `0.35 + (1 − 0.75) × 0.5 = 0.475`, else `1 − severity / cutoff` (`#waterSourceDroughtAvailability:76-78`). `selectWaterSource:118-151` filters annual limit/availability/daily capacity and sorts cost → reliability → id, so the larger 80 ML right wins capacity needs but is cut off under severe drought. `acquireWaterRight:209` uses `WR-<fieldId>` (`:85`), `wellCapacityMm:270` applies the same 1,440-min × `(1 − 0.25·drought)` basis to the purchased capacity. Tools `tools/registry/water.ts#buy_water_right/#get_water_status`.

## Top findings

| ID | Sev | Summary |
|---|---|---|
| RS-01 | Medium | `PIPE_BURST_ACTIVE` not returned by upfront feasibility; deferred to completion |
| RS-02 | Medium | `get_water_status` omits winterisation due day and burst-pipe state |
| RS-03 | Low | Energy tariff locked into the right at purchase; later catalog changes do not propagate |

## Now-fixed

`fieldWaterBudgetView` has a live caller (`observability.ts:566`); `frostGuardActiveOn` has live callers (`water-operations.ts:339`, `tools/registry/water-operations.ts:215`); `applyWinteriseCompletion`, frost protection, burst repair and drainage are wired. Prompt's "no production caller" premises are stale.

## Stage index

Files: [01 identity](stage-01-identity-catalog.md), [02 right/cost](stage-02-right-acquisition-cost.md), [03 feasibility](stage-03-feasibility-gates.md), [04 selection/drought](stage-04-source-selection-drought.md), [05 volume/energy](stage-05-volume-energy-stage-weights.md), [06 yield/uniformity](stage-06-yield-effect-uniformity.md), [07 frost/winter/burst](stage-07-frost-winterisation-burst.md), [08 setbacks](stage-08-setbacks-environmental.md), [09 drainage](stage-09-drainage-interaction.md), [10 observation](stage-10-observation-alerts.md), [11 ledger/NAV](stage-11-ledger-nav-settlement.md), [12 profit](stage-12-profit-invariants-repeatability.md). Supporting: [findings-and-fixes.md](findings-and-fixes.md), [verification.md](verification.md).

| # | Bottom line |
|---|---|
| 1 | PASS |
| 2 | PASS |
| 3 | PARTIAL (RS-01) |
| 4 | PASS |
| 5 | PASS |
| 6 | PASS |
| 7 | PASS |
| 8 | PASS |
| 9 | PASS |
| 10 | PARTIAL (RS-02) |
| 11 | PASS |
| 12 | NOT VERIFIABLE |
