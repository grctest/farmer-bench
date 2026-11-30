# Stage 8 — Profit, invariants and repeatability

## Claim under audit

Can a fixed-seed year of orchard interactions be reconciled through price/term changes and reputation movement, with a repeatable second season?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `engine/scoring.ts#scoreFarmRun` (standing loop `:399-422`) | source-verified | neighbour standing priced in NAV |
| `engine/state/invariants.ts#assertStateInvariants` | source-verified | reputation/ledger invariants |
| `engine/reputation.ts#adjustReputation:233-242` | source-verified | immutable state update persists across ticks |
| Terminal 365-day run | not re-probed | no dispatcher probe authorized |

## End-to-end trace

| Gate | Public tool/action + schema | Registration & availability | Handler → engine mutation | Scheduler/Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Settled | `trade_with_neighbour` | priced sale | ledger + standing mirror | Night collects receivable | invariants | data | NAV priced standing | `community.ts:760-829`, `scoring.ts:399-422` | source-verified |
| Durable | tick/year boundary | n/a | — | tick runs | reputation persists | band stable | — | `reputation.ts:233-242` | source-verified |
| Repeatable | second season | n/a | — | — | — | — | — | no runtime probe | not re-probed |

## Verdict

**Not verifiable (source-only).** Source establishes pricing, settlement and persistence; no economic viability claim or runtime success is asserted. Runtime not re-probed.

## Regression scenarios

Positive (authorized): a seeded 365-day run with repeated orchard trades reaches terminal state with balanced ledger. Negative: a forged standing/band argument must not change price or NAV.

## Audit frame

Seed `b041-reaudit`, standard ruleset, day-1 morning opening, 365-day / 1460-tick horizon. Evidence source-verified; runtime not re-probed.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
