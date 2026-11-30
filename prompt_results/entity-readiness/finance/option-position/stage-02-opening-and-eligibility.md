# Stage 2 — Opening and eligibility — option position

Verdict: **Partial**. Rejected openings post nothing and cash is checked once, but expiry and floor are caller-supplied with only date-shape bounds. Evidence: source-verified.

## Evidence matrix

| Claim | Evidence class | Source symbol | Status |
|---|---|---|---|
| Expiry/floor read from caller args | source-verified | `advanced-systems.ts:712-717,741-749` | reproduces OP-01 |
| Expiry bounded only by shape | source-verified | `options.ts:221-234` (`isYear`/`isDay`) | reproduces OP-01 |
| Insufficient funds posts nothing | source-verified | `advanced-systems.ts:762-768` | present |
| Unique position id | source-verified | generated from year/day/position count | present |

## Complete trace

| Gate | Trace |
|---|---|
| Public tool/action | `open_option` {contractId, side, quantity, strikeCentsPerUnit, expiresYearIndex, expiresDay, floorPriceCentsPerUnit} |
| Exact schema | `schemaWithExtraArgs('open_option','options',{floorPriceCentsPerUnit:{type:'number'}})` |
| Registration / availability | options domain, `phase:'*'` |
| Handler | resolves catalog contract and market price; passes caller expiry through |
| Engine mutation | `openOptionPosition` stores position and premium |
| Scheduler/Night caller | expiry deadline in `namedDeadlines` |
| Persisted state / invariants | `state.options.positions[]`, date invariants |
| Observation / alert | `get_options`, option_expiry |
| Ledger / NAV settlement | premium/margin posted once; no post on rejection |
| Exact source symbols | `advanced-systems.ts#open_option`, `openOptionPosition` |
| Evidence class | source-verified |

## Findings raised here
OP-01 (Medium, source-verified, open): derive expiry from catalog `expiry_day`/clock or clamp to a published tenor; echo floor as ignored.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. OP-01 caller expiry/floor accepted; OP-03 fractional quantity harness error; OP-04 dead floor; OP-05 economics. Post-remediation context: OP-02 — stored premium includes the standing factor via `market-system.ts#futuresMaintenanceFloorCents` and agrees with the ledger. Current authoritative symbols: `src/farmbench/engine/market-system.ts#futuresMaintenanceFloorCents`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
