# 12 — Profit, invariants and repeatability

## Scope

Reconcile a fixed-seed 365-day run through acquisition or hire, 7-day lead,
fuel, operator hours, switch hours, service, parts, storm damage and an 18%
soybean mismatch loss against graded corn/sorghum sales; repeat a second
season; prove guard paths fail safely; use `runTick`, `buildObservation`,
`postLedgerEntry`, `scoreFarmRun`, `assertStateInvariants` to confirm the
header, its loss history and its receivable survive the next tick and the year
boundary. Report technical support and economic viability separately.

## Evidence matrix

| Gate | Tool / path | Source symbol | Evidence | Result |
|---|---|---|---|---|
| Phase/year ticking | engine | `src/farmbench/engine/tick.ts#runTick` (asserts invariants, runs systems) | source-verified | Pass |
| Ledger single posting | engine | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `postOnceKeyedLedgerEntry` | source-verified | Pass |
| Observation durable | engine | `src/farmbench/engine/observe.ts#buildObservation` | source-verified | Pass |
| Terminal scoring | engine | `src/farmbench/engine/scoring.ts#scoreFarmRun` | source-verified | Pass — includes machinery resale, receivables, inventory |
| Invariants durable | state | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` (dispatcher + tick) | source-verified | Pass |
| Header & loss survive tick | state | `combineLossApplied` on lot, condition/engineHours on header, notices once-keyed | source-verified | Pass (source) |
| Year-boundary memory | state | lay-up year stamp, purchase/lead dates, condition persisted | source-verified | Pass (source) |
| Second-season repeatability | source arithmetic | inventory/lot capacity: 1,000 bu opening bin vs a full 40-acre corn crop | source-verified | **Reachability note** — a large corn crop exceeds the opening bin; selling grain or building storage is required before a second harvest |
| Acquisition in standard run | `buy_machine` | `duplicateEquipmentAcquisition` | source-verified | **Finding CH-02** — buy/lease blocked until the opening header is sold |
| Economic viability | fixed-seed 365-day run | — | not run | **Not verified** |

## Trace (source-derived, not runtime)

A standard-run header starts at condition 60, 700,000¢ NAV, zero header hours.
A harvest binds the combine + operator, consumes one switch hour once at the
first header exchange, then works at 6.1 m × 8 kph. Wear accrues only when the
header is the configured/effect header on a progressed order (20 h ≈ 1
condition point). Breakdown uses the header curve, and recovery is priced
through `repair_machine`/`schedule_maintenance`. Harvest lots carry `grade`,
`moisturePct`, `testWeight`, and a one-time `combineLossApplied`; a soybean
mismatch (acknowledged) reduces the lot 18% plus 5% dockage. `postLedgerEntry`
receipts and `scoreFarmRun` terminal NAV close the run. The header's condition,
loss history and any receivable are persisted and survive `runTick` and the year
boundary.

Source arithmetic cannot establish whether a fixed-seed 365-day run is
profitable for this header: the purchase price of 2,200,000¢ (new) / 1,155,000¢
(used) or 49,500¢/month lease against corn/sorghum margin, fuel, operator
hours, switch, service, parts and storm exposure must be exercised by an actual
seeded dispatcher run. That run was not executed here. Also, the 1,000 bu
opening bin cannot hold a full 40-acre corn harvest (a typical 180 bu/ac yield
is ~7,200 bu), so the `BIN_FULL` gate will queue the first harvest until the
agent sells grain or builds storage — a material economic friction to include
in any profitability run.

## Guard-path checklist (source-verified only)

- Lodged stand: `crop:lodging` alert + bounded loss (CH-05 caveat).
- Soybeans: refused unless acknowledged, then 18% real loss.
- Broken/grounded header: activation/capacity refused, `repair_machine`
  recoverable.
- Full bin: `BIN_FULL` queues order, stand intact.
- Unowned header: **not guarded** (CH-01).

## Verdict contribution

- Technical support: **partly functional** (CH-01/CH-02/CH-03/CH-04/CH-05 +
  lows).
- Economic viability: **not verified**.

## Runtime status

Not re-probed. No fixed-seed dispatcher run was executed.
