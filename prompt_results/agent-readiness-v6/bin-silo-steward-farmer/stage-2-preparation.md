# Stage 2 - Preparation

`manage_storage action=prep_bin` and its downstream Night shrink multiplier.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | pass | `manage_storage` (`src/farmbench/tools/registry/storage.ts:1814`) dispatches `prep_bin` (`:1595`, `:1823`). |
| Reachable | pass | Needs an empty-ish bin, cash and owner hours. |
| Executed | pass | Stamps prep year/day and bait, posts ledger (`storage.ts:614-660`). |
| Effective | pass | Night shrink reads the stamp (`src/farmbench/engine/market-system.ts:518-528`). |
| Observable/recoverable | pass | `VALIDATION_ERROR` with occupied/threshold, `INSUFFICIENT_FUNDS`, `NO_OPERATOR`, `alreadyPrepped`. |
| Settled/durable | pass | Stamp persists; one-time debit. |
| Repeatable/economical | pass | Bait/prep multipliers are bounded constants. |

## Trace

- Public tool/action and schema: `manage_storage {action: 'prep_bin', structureId, baited?}`.
- Registration/availability: provider-visible.
- Handler: `prepBin` in `src/farmbench/tools/registry/storage.ts` (`:540-674`).
- Engine mutation: `lastBinPrepYearIndex`, `lastBinPrepDay`, `binBaited` on the structure.
- Scheduler/Night caller: `src/farmbench/engine/market-system.ts:518-528`.
- Persisted state/invariants: prep freshness window; empty-bin fraction.
- Observation/alert: status action `bin_prep_status` (`storage.ts:676`).
- Ledger/NAV: `BIN_PREP_COST_CENTS` 2,500 debit (`src/farmbench/engine/storage-logistics.ts:341`).
- Source symbol: `src/farmbench/engine/storage-logistics.ts#binPrepSpoilageMultiplier` (`:666`), `#BIN_PREP_EMPTY_FRACTION` (`:345`).
- Evidence class: source-verified.

## Notes

Prep is refused when the bin holds more than 2% of capacity
(`storage.ts:570-586`), and the Night multiplier declines to credit a stamp
when the bin is over that fraction (`storage-logistics.ts:680-689`), so
prepping then filling still works. The multiplier's parameter type omits
`capacity` and casts for it (`:679`) - see F-42-2.
