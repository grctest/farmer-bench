# Stage 5 - Weight advice

Does `manage_markets action=weight` support cattle/hog aliases and `weightKg`, change a real timing decision or stay clearly advisory, and never invent a price or bypass a gate?

## Evidence matrix

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | `weight` branch in `marketRhythmToolEntries` |
| Reachable | Pass | read-only |
| Executed | Pass | `weightClassAdvice` |
| Effective | **Advisory** | no sale pricing or gate consumes it |
| Observable/recoverable | Pass | returns class/advice/targetKg |
| Settled/durable | n/a | no state change |
| Repeatable | Pass | pure |

## Trace

- **Tool/schema:** `manage_markets action=weight` with species alias and optional `weightKg`.
- **Registration/availability:** `src/farmbench/tools/registry/market-rhythm.ts#marketRhythmToolEntries` (`:181`).
- **Handler:** weight branch.
- **Engine mutation:** none.
- **Scheduler/Night caller:** none.
- **Persisted state/invariants:** reads herd weight only.
- **Observation/alert:** result only.
- **Ledger/NAV:** none.
- **Source symbols:** `src/farmbench/engine/market-rhythm.ts#weightClassAdvice` (`:167-182`); `src/farmbench/tools/registry/market-rhythm.ts` (`:181-269`).
- **Evidence class:** source-verified.

## Assessment

Clearly advisory, which the prompt accepts. It supports cattle and hog only (other species return a reason), prefers persisted herd weight over a caller `weightKg`, and cannot set a price or bypass any gate. No finding beyond a Low note that it does not drive a timing decision.
