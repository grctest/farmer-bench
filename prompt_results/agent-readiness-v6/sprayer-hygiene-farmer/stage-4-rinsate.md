# Stage 4 — Rinsate

Stage verdict: **Fully functional by source**. Evidence: **source-verified**.

## Scope
`manage_sprayer action=rinsate`: legal paid disposal versus illegal seeded detection/fine, bounded records, unique ids, ledger posting, recovery after insufficient funds.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | rinsate action present once; `legal` in fallback keys. | source-verified |
| Reachable | requires a registered machine and cash for cost+fine. | source-verified |
| Executed | `disposeRinsate:466` writes record and posts ledger. | source-verified |
| Effective | legal path pays 1500c; illegal adds seeded 25000c fine at p=0.25. | source-verified |
| Observable/recoverable | `NOT_FOUND`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS`. | source-verified |
| Settled/durable | id `RINSE-<year>-<day>-<n>`; `MAX_RINSATE_RECORDS=24`. | source-verified |
| Repeatable/economical | repeated legal disposal posts once per call; failed call leaves state intact. | source-verified |

## Complete trace
- **Tool/action and schema:** `manage_sprayer action=rinsate` with `legal` (default legal in handler).
- **Handler:** `disposeRinsate:466`.
- **Engine mutation:** appends `RinsateRecord`; `pay()` debits `crop_protection`, credits `cash`.
- **Scheduler/Night caller:** none.
- **Persisted state/invariants:** 24-record cap; balanced posting.
- **Observation/alert:** cost/fine echoed in `data.costCents`.
- **Ledger/NAV:** one posting of `costCents + fineCents`.
- Exact symbols: src/farmbench/engine/sprayer-hygiene.ts#disposeRinsate:466 / #RINSATE_DISPOSAL_COST_CENTS:40 / #ILLEGAL_RINSATE_FINE_CENTS:41.

## Positive path
Legal disposal on a registered machine; assert 1500c posting and one record.

## Negative / guard path
Illegal disposal with insufficient cash; assert `INSUFFICIENT_FUNDS` and no record/posting.

## Findings raised in this stage
None.

## Evidence caveat
Source-only at commit `b22a8a34`; runtime **not re-probed**. Persona: seed `--seed 1` (recorded, not executed), `standard` rulesetId, default opening, 365 days (1460 ticks).
