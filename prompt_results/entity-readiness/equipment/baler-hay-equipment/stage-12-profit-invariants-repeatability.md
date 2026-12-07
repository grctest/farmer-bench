# Stage 12 — Profit, invariants and repeatability

**Question:** Can a fixed-seed 365-day year reconcile purchase/lease, diesel, maintenance, repairs, lay-up against bale quality, spoilage/combustion, contractor fees and ending NAV; does a second year persist state; and do `assertStateInvariants`, `postLedgerEntry` and `runTick` hold?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass (invariants on post-invoke state) | source-verified |
| Repeatable & economical | **Not verifiable** — no runtime run | not re-probed |

## Evidence matrix

| Claim | Location | Class | Verdict |
|-------|----------|-------|---------|
| Tick drives work orders, Night passes, forage spoilage | `src/farmbench/engine/tick.ts:87` `runTick` | source-verified | Pass |
| Ledger posts once with clock | `src/farmbench/engine/ledger.ts:147` `postLedgerEntry` | source-verified | Pass |
| Invariants on post-invoke state | `src/farmbench/engine/state/invariants.ts:117` `assertStateInvariants`; `src/farmbench/runner/dispatcher.ts` | source-verified | Pass |
| NAV counts machines + bales + receivables | `src/farmbench/engine/scoring.ts:565-605`, `:1028` `scoreFarmRun` | source-verified | Pass |
| Persistence of lots/condition across year | State records (`ForageLotRecord`, `MachineState`), `src/farmbench/engine/state/types.ts` | source-verified | Pass |
| Economic viability of the baler | — | **not re-probed** | Unproven |

## Reconciliation sketch (source-derived, not a run)

- Capital: 3,500,000¢ new (or 1,837,500¢ used) + 7-day lead.
- Operating: diesel (tractor, ~catalog fallback L/h × hours), service 2%·value + 12,000¢ per 100 h, repairs on breakdown, lay-up 8,500¢.
- Revenue: bale lots at 18¢/kg × quality/moisture/delay factors, minus storage cost; combustion/spoilage losses; straw bedding at 12¢/kg.
- This is a structural sketch, not a P&L; catalog prices are `estimate`/`low`, so no profitability claim is made.

## Specifics and gaps

- No `bun test`, no dispatcher probe, no live provider was run (brief rule). The technical path is source-verified; the economic result is **not established** for any seed.
- Second-year persistence is structural (state records persist) but not exercised.
