# 10 — Resale, auction and NAV

## Scope

Condition-scaled dryer resale, disposal that removes the asset and the
controller, no caller price, cash/NAV posting once, and the dryer's inclusion
in `scoreFarmRun`.

## Trace

| Gate | Tool / action & schema | Registration / availability | Handler | Engine mutation | Persisted state / invariants | Observation | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Resale value | none | — | — | `dryerResaleValueCents` exists, zero production callers | — | not published | — | `src/farmbench/engine/machinery.ts#dryerResaleValueCents` | `source-verified` |
| Auction settlement | none | — | — | `dryerAuctionSettlement` exists, test-only | — | — | — | `src/farmbench/engine/machinery.ts#dryerAuctionSettlement` | `source-verified` |
| Disposal | none | — | — | `withDryerDisposed` exists, test-only | would drop `state.dryer` | — | — | `src/farmbench/engine/machinery.ts#withDryerDisposed` | `source-verified` |
| Public sale paths | `sell_structure`, `sell_machine` | structures/machinery | — | iterate `state.structures` / `state.machinery.machines` only | — | — | — | `src/farmbench/tools/registry/structures.ts#sell_structure` | `source-verified` |
| NAV | `scoreFarmRun` | scoring | — | no `dryer` reference; fuel/asset value not counted | — | — | NAV excludes dryer | `src/farmbench/engine/scoring.ts#scoreFarmRun` | `source-verified` |
| Controller disposal | `sell_automation` | operations | `sellAutomationAsset` | only sells automation asset rows, not the dryer | — | — | — | `src/farmbench/engine/automation-assets.ts#sellAutomationAsset` | `source-verified` |

## Evidence matrix

| Gate | Result | Detail |
|---|---|---|
| Exposed | no | no dryer sale/disposal action |
| Reachable | no | no path to sell `state.dryer` |
| Executed | no | engine helpers test-only |
| Effective | no | no cash realization |
| Observable | no | no resale readout |
| Settled / durable | no | no ledger posting |
| Repeatable | no | — |

## Status

- Outcome: **Not functional**. Finding GD-02.
