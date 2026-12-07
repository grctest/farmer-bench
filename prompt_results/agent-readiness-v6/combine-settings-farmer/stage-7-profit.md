# Stage 7 — Profit

Whether a recorded 365-day year rewards tuned machines and punishes wrong
headers, rocks, poor timing and downtime.

## Evidence matrix

| Gate | Result | Evidence class | Symbol / file:line |
| --- | --- | --- | --- |
| Rewards tuning | Pass (mechanism) | source-verified | out-of-window concave/fan/speed raises rotor loss `src/farmbench/engine/harvest.ts:366-404` |
| Punishes wrong header | Pass (mechanism) | source-verified | 18% loss + 5% dockage `src/farmbench/engine/harvest.ts:437-468` |
| Punishes rocks | Partial | source-verified | damage+downtime `src/farmbench/engine/harvest.ts:517-528`; no trap toggle (H1) |
| Punishes downtime | Pass (mechanism) | source-verified | `outOfService` blocks binding via `machineCapabilityVerdict` `src/farmbench/engine/scheduler/machine-capability.ts` |
| Second cycle | Not verified | — | no runtime probe |
| Terminal ledger/NAV/invariants | Not verified at runtime | source-verified invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants`, `src/farmbench/engine/scoring.ts#scoreFarmRun` |

## Trace

- Scheduler/Night: `scoreFarmRun` `src/farmbench/engine/scoring.ts`.
- Persisted state: terminal ledger, inventory, NAV.
- Evidence class: mechanism is source-verified; **persona profitability is not
  established** (no fixed-seed run; seed 42 only a declared setup).

## Separation

- Technical: the loss levers exist and are consumed; rock avoidance is not
  reachable.
- Economic: unknown. One seed or a reference farm would not prove it.

Stage verdict: **not verifiable** economically; **partially functional**
technically.
