# Stage 1 — Identity and catalog

## Claim under audit

Is `COUNTERPARTY.processor` a real, pre-seeded reputation key exposing the processor?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `reputation.ts#COUNTERPARTY:18-42` | source-verified | `processor:'processor'` at `:28` |
| `reputation.ts#createReputationState` | source-verified | pre-seeds all `Object.values(COUNTERPARTY)` at 50 |
| `catalog/data/community/neighbours.json`, `landlords.json` | source-verified | no processor NPC id (P-01) |
| `negotiation.ts#counterpartyKind:43` | source-verified | classifies processor counterparty |

## End-to-end trace

| Gate | Public tool/action + schema | Registration & availability | Handler → engine mutation | Scheduler/Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Exposed | `send_to_processing` | registry entry, phase M/A/E | sale + standing write | n/a | `state.reputation` | generic counterparty slice | receivable + standing | `markets.ts#marketsToolEntries` | source-verified |
| Identity | global key | pre-seeded | single record | n/a | reputation | band | — | `reputation.ts:28`, `:383-391` | source-verified |

## Verdict

**Mostly functional.** A real pre-seeded key exists; it is global rather than per-processor (**P-01**). Runtime not re-probed.

## Regression scenarios

Positive: a processor sale reads a seeded score of 50. Negative: after P-01, two processor ids keep independent scores.

## Audit frame

Seed `b041-reaudit`, standard ruleset, day-1 morning opening, 365-day horizon. Evidence source-verified; runtime not re-probed.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `VALUE_ADDED_PENDING_EXPIRY_DAYS`. Open finding(s) carried here: `P-01`. No runtime provider or full suite was run.
