# Gate 5 — Persistent

Verdict: **Pass**, with a year-stamp caveat.

| State | Persistence rule | Symbol | Evidence |
|---|---|---|---|
| Wet clocks | `wetHoldingHours` accumulates across phases, cleared only when dried/aerated below safe moisture | `advanceWetHoldingClocks` (`engine/storage-logistics.ts:788`), `clearWetClockIfDry` (`engine/drying.ts:119`) | source-verified |
| Prep stamp | only prices the year it was written; stale/cross-year reads 1.0 | `binPrepStampMatchesYear` (`engine/storage-logistics.ts:633`) | source-verified |
| Failed flags | asset `failed` + `failedYearIndex`/`failedDay` persist | `applyStorageExplosion` (`engine/infrastructure-assets.ts:2280`) | source-verified |
| Pest contamination | sticky until paid bait | `pestContaminated` (`engine/storage-logistics.ts:465`), `baitStoragePests` (`:510`) | source-verified |
| Grade aging | `lastMarketGradeAgeOrdinal` survives | `engine/market-system.ts:619` | source-verified |
| Receivables/liability | ledger accounts persist to NAV | `postLedgerEntry`, `computeNav` (`engine/scoring.ts:777`) | source-verified |

Caveat: prep freshness is deliberately cross-year-invalidated, so a bin prepped near year end must be re-prepped in the next crop year. That is a designed gate, not a reset of spoilage/grade/failure state.
