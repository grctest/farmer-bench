# Stages 7-8: Probe and Evidence

## Stage 7 — Probe

Intended probe: a reserve-met auction and a reserve-failed auction under a fixed seed, comparing cash and herd.

| Field | Trace |
|---|---|
| Public tool/action & schema | `manage_livestock {action:'auction', herdId, headCount}` |
| Registration / availability | n/a |
| Handler | registry-livestock-depth.ts:267 |
| Engine mutation | Expected: met → cash up, head down; failed → both unchanged. |
| Scheduler/Night caller | n/a |
| Persisted state & invariants | n/a |
| Observation/alert | Expected codes `OK` vs `AUCTION_UNSOLD`. |
| Ledger/NAV settlement | n/a |
| Source symbol | registry-livestock-depth.ts:421 |
| Evidence class | **Not run** (no probe authorized) |

Because the reserve is engine-fixed at 0.85 × welfare-adjusted base and the bids are drawn around that base, a failed auction is reachable in principle when all three seed draws are low, but that is source-derived reasoning, not a probe.

## Stage 8 — Settlement and evidence

| Field | Trace |
|---|---|
| Full loop | Herd → sealed bid ladder → auction settlement → cash. |
| 365-day outcome | `not re-probed`. |
| Economic effect | Source-verified deductions on a sold lot; unsold has none. |
| Evidence class | source-verified wiring; committed-artifact design intent ([[lat.md/livestock]], [[lat.md/livestock-systems]], [[lat.md/events-markets]], [[lat.md/marketing-channels]]); runtime not re-probed |

The sold-lot mechanic is real (cash is posted net of fees). A 365-day economic result cannot be asserted in this audit.
