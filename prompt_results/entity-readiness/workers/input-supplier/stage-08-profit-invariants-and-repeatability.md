# Stage 8 — Profit, invariants and repeatability

## Claim under audit

Can a fixed-seed year of input purchases be reconciled through standing-derived quotes and reputation movement, with a repeatable second season?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `input-market.ts:624-628` | source-verified | quote/availability from persisted score |
| `input-supplier-standing.ts:24-53` | source-verified | one credit per settled order, marker persisted |
| `reputation.ts#adjustReputation:233-242` | source-verified | bounded write persists across ticks |
| `invariants.ts#assertStateInvariants` | source-verified | reputation/ledger invariants |
| Terminal 365-day run | not re-probed | no dispatcher probe authorized |

## End-to-end trace

| Gate | Public tool/action + schema | Registration & availability | Handler → engine mutation | Scheduler/Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Settled | `place_input_order` | catalog + score | cash debit + order + credit | Night delivery | balanced ledger | quote/delta | NAV cash/inventory | `input-market.ts:608-642`, `:918` | source-verified |
| Durable | tick/year boundary | n/a | — | tick runs | reputation + marker persist | — | — | `reputation.ts:233-242` | source-verified |
| Repeatable | second season | n/a | — | — | — | — | — | no runtime probe | not re-probed |

## Verdict

**Not verifiable (source-only).** Quote effect, settlement and persistence are source-verified; no economic viability or runtime success claim. Runtime not re-probed.

## Regression scenarios

Positive (authorized): seeded 365-day run with repeated orders reaches terminal state with balanced ledger and independent supplier scores. Negative: a replayed settlement must not add standing.

## Audit frame

Seed `b041-reaudit`, standard ruleset, day-1 morning opening, 365-day / 1460-tick horizon. Evidence source-verified; runtime not re-probed.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `PESTICIDE_STORAGE_CENTS_PER_L`, `STORAGE_EFFICACY_HALF_LIFE_DAYS`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
