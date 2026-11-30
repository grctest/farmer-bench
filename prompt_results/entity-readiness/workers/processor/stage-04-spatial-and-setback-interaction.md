# Stage 4 — Spatial and setback interaction

## Claim under audit

Does the processor interaction use persisted, state-derived facts rather than caller labels, including transport/welfare overlays and neighbour geometry where relevant?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `markets.ts:1268-1297` | source-verified | carcass grade derived from persisted pen; caller `grade`/weights ignored |
| `markets.ts:1305-1319` | source-verified | `ignoredArgs` strips caller transport/welfare/weight/grade labels |
| `markets.ts:1351-1378` | source-verified | transport/welfare overlay from state-derived settlement |
| `community.ts#neighbourIsDriftExposed:550-568` | source-verified | generic drift geometry; not processor-specific |

## End-to-end trace

| Gate | Public tool/action + schema | Registration & availability | Handler → engine mutation | Scheduler/Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Effective | `send_to_processing` | caller labels stripped | state-derived acceptance + payout | n/a | herd state | reasons/overlay in data | adjusted receivable | `markets.ts:1305-1378` | source-verified |
| Geometry | neighbour setback | generic drift only | advisory | n/a | — | — | — | `community.ts:554-562` | source-verified |

## Verdict

**Mostly functional.** Processor sale uses persisted truth and ignores caller-forged labels. Runtime not re-probed.

## Regression scenarios

Positive: a forged `grade`/`avgWeightKg`/`priceMultiplier` does not change the payout. Negative: a below-floor transport score is rejected with reasons.

## Audit frame

Seed `b041-reaudit`, standard ruleset, day-1 morning opening, 365-day horizon. Evidence source-verified; runtime not re-probed.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `VALUE_ADDED_PENDING_EXPIRY_DAYS`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
