# Stage 6: Losses — farm-security farmer

Evidence: **source-verified** from current `src/` reads on 2026-11-27; prior audits are historical leads only. No operator-authorized fixed-seed dispatcher probe, `bun test`, check chain or model provider was run — runtime behavior is **not re-probed**. Design horizon: 365 days / four phases; no seed, ruleset or opening scenario is claimed as run evidence.

## Verdict
Technical support: **Partially functional** — severity loss is scaled and posted once, but capped by available cash with no receivable.

## Evidence matrix
| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Theft event timing | `theftNight` `transfers-night.ts:155-163` filters `eventId==='theft' && startTick===clock.ticks` | source-verified | pass |
| Severity scaling | 25k/10k/2.5k × `theftDeterrenceFactor` `:166-174` | source-verified | pass |
| Cash cap | `Math.min(next.finance.cashCents, rawLossCents)` `:175`; `if(loss<=0) continue` `:176` | source-verified | **gap (F3)** |
| One ledger posting | `applyEffects` `losses` debit/cash credit `:177-190` | source-verified | pass |
| Night ordering | `createFinanceSystem` `finance-system.ts:89,133` after rent/patronage/tax passes; registered `systems.ts:215` | source-verified | pass |
| Observation | notices via `applyEffects`; `securityStatusView` factor | source-verified | pass |

## Complete trace
- **Event source**: `state.events` theft events (`startTick` gate) — no reprocessing on later ticks.
- **Invariants**: `assertStateInvariants` after tick.
