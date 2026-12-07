# Verification

## Method
Source-first review of `livestock-sale-gate.ts`, `livestock-movements.ts` (symbols), `livestock-reporting` via sale gate, `drying.ts`,
`storage-logistics.ts` (symbols), `machinery.ts` (symbols), `scheduler/carry-over.ts`, `scheduler/capacity.ts`,
`water-rights.ts`, `soil.ts` (symbol), `community.ts`, `food-safety.ts`, `livestock-processing.ts`,
`finance/obligations-night.ts`, `ledger.ts`, `scoring.ts`, `observe-alerts.ts`.

## Source-derived checks
| # | Check | Result |
|---|---|---|
| 1 | Each hop has a persisted carrier | **Partial** — zone distance and processor booleans are caller-derived (F1, F2) |
| 2 | Live reader at the target | Pass for drift, storage, water, machine chains |
| 3 | Compounding bounded | Pass — drift ≤ 0.9; co-storage cap 25 points |
4 | Origin stamp survives rollover | Pass — `HealthEpisodeState.startedYearIndex`, movement records, standing |
| 5 | Single refusal authority | Pass — `livestockSaleGate`, `sharedOutletLotBlock` |
| 6 | Recovery once-only | Pass — treatment id, burst cleared only by repair |
| 7 | Settlement once | Pass — `postLedgerEntry` once-key + balanced |
| 8 | Donation/collateral cannot launder | Pass at shared outlet; honey coverage **gap** (F3) |
| 9 | Caller attestation discarded | Pass at gate layer (`callerAttestationIgnoredArgs`); processor helper **gap** (F2) |
| 10 | Deterministic ordering | Pass structurally — `compareCodeUnits`, sorted mate indexes |

## Coupling coverage
| Path | Status |
|---|---|
| Animal → herd/cohort | source-verified via `advanceHerdForTick`/`settleMortality` |
| Herd → buyer/processor | sale gate verified; processor acceptance **gap** (F2) |
| Wet grain → bin/dryer/buyer | source-verified |
| Broken machine → missed window | source-verified via capacity + carry-over |
| Water → soil → crop | burst gate shared (`applyBurstFromField`); caller water state not fully verified |
| Air/drift → neighbour | source-verified |
| Shared people → capacity | **coverage gap** — `advanceOwnerWellbeing`/`fatigueCapacityMultiplier` exist, but injury→persisted worker marker was not traced in this pass |
| Storage/finance → NAV | source-verified |

## Replay / year-boundary assertions
- Episode, movement, standing and lot clocks are absolute/persisted and survive day 365.
- Paused-order aging uses `absoluteRunDay`.

## Explicit non-re-probed statements
- **Runtime not re-probed.** No seed-1/2/3, 730-day or `realism_v1` run; no dispatcher probe (none authorized).
- No tests, lint, typecheck, `lat check`, full checks or providers were run.
- Gate 10 is **Not verifiable**, not passed.
