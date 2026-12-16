# Stage 2 - Preparation

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - `manage_storage action=prep_bin` |
| Reachable | Pass - M/A/E, cash 2,500, owner hours, empty-ish bin |
| Executed | Pass (source) - stamp written, ledger posted |
| Effective | Pass (source) - prepped/baited multipliers consumed at Night |
| Observable/recoverable | Pass - insufficient funds names operating line |
| Settled/durable | Pass (source) - idempotent for the same stamp |
| Repeatable/economical | Partial (`M-42-3`) |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Prep cost is 2,500 cents and needs owner hours | `src/farmbench/engine/storage-logistics.ts#BIN_PREP_COST_CENTS`; `src/farmbench/tools/registry/storage.ts:890-925` | SV |
| Emptiness is enforced at prep time | `storage.ts:864-880` (`BIN_PREP_EMPTY_FRACTION`) | SV |
| Prep freshness keys on year/day | `storage-logistics.ts#binPrepStampMatchesYear`, `#binPrepFreshDaysRemaining` | SV |
| Multipliers by prep/baited state | `#BIN_PREP_MULTIPLIER_PREPPED`, `#BIN_PREP_MULTIPLIER_BAITED` | SV |
| Night shrink consumes the multiplier | `src/farmbench/engine/market-system.ts:623` | SV |
| A nearly-empty bin is priced as unprepped | `#binPrepSpoilageMultiplier` (lines 687-697: returns UNPREPPED when `storedQuantity <= max(1, capacity*EMPTY_FRACTION)`) | SV |

## Trace

- Tool: `manage_storage action=prep_bin`.
- Availability: M/A/E, empty-ish, cash, owner hours.
- Handler mutation: structure prep stamp, bait flag, cash.
- Night: shrink multiplier.
- Persisted state: structure fields.
- Observation: alreadyPrepped/stampMatchesYear.
- Ledger/NAV: storage expense.
- Rejection/recovery: insufficient funds/cap.

## Notes

`M-42-3` residual: the multiplier now receives stored quantity at Night, but its early return means a freshly prepped bin holding a small quantity gets no prep benefit, and the rule lives only here rather than as one shared emptiness predicate.
