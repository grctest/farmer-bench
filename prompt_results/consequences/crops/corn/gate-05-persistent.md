# Gate 5 — Persistent (corn)

Run identity: seed `1`, ruleset `standard`, canonical opening, observability `full`,
livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance
`pragmatist`, 365-day horizon; year-boundary claims use the 730-day horizon by source
inspection only. No runtime probe was authorized.

**Gate verdict: PARTIAL (source-verified).** Field, soil, lot, work-order and ledger state
survive ticks, phases and the crop-year rollover; nothing in the rollover path clears a
corn stand, seedbank, compaction, resistance, lot moisture/grade or debt. Two persistence
links are missing for a never-harvested corn stand: no corn carry-over marker is written,
and its NAV is not marked down as its harvest value decays (finding F2).

## Trace tuple

| Element | Corn evidence |
|---|---|
| Public tool/action and schema | Omission across `end_day`/`wake_in_days`; next-year `plant_field`; `get_field_status` read; `manage_storage`; `sell_spot`. |
| Registration and availability predicate | All phase-gated; the persistence is engine-driven, not tool-driven. |
| Handler | Next-year planting handler reads `fieldHistory` and `cropStand`; storage/sale handlers read lot stamps. |
| Engine mutation | `src/farmbench/engine/field-history.ts#withFieldHistory` keeps the last four seasons; `src/farmbench/engine/soil.ts#advanceWeedSeedbank`; `src/farmbench/engine/soil-grading.ts#deepCompactionCarryover`; `src/farmbench/engine/agronomy.ts` stand advance; lot aging in `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality`. |
| Scheduler/Night caller | `createAgronomySystem`; `createMarketSystem`; `createFinanceSystem` (ledger obligations); clock rollover in `src/farmbench/engine/clock.ts#advancePhase`. |
| Persisted state | `field.cropStand` (including across the year boundary), `fieldHistory`, `weedSeedbank`, compaction, `sprayResistance`, inventory lots with moisture/grade/`storageLossPct`/`pestContaminated`, ledger entries, receivables/liabilities, notices. |
| Observation/alert | Field status and history, unharvested carry alert (only for pumpkin/dry bean), lot storage readouts, NAV breakdown. |
| Recovery action | Harvest/terminate the old stand, rotate, deep tillage, bait, dry/aerate, sell/dispose, pay debt. |
| Buyer/disposal gate | `effectiveGradeForLot`; `lotGradeHoldQuarantineBlock`; `buyerStandingBlock`. |
| Ledger/NAV settlement | Ledger entries and balances persist; `computeNav` reads the same records at day 365 and 730; forced-liquidation basis applies at terminal. |
| Exact source symbol | `src/farmbench/engine/field-history.ts#UNHARVESTED_HISTORY_MARKERS` (line 689); `src/farmbench/engine/crop-valuation.ts#growingCropValueCents` (line 42); `src/farmbench/engine/scoring.ts` (lines 1489–1490). |
| Evidence class | source-verified. |

## Persistence matrix

| State | Survives year boundary? | Bound / caveat |
|---|---|---|
| Annual corn `cropStand` | Yes — no rollover clears it; only perennial stands expire at day 365 Night (`src/farmbench/engine/agronomy.ts`, lines 1417–1421) | Blocks replanting until harvested or replant-terminated |
| `shatterPct` | Yes, on the stand | Not priced into NAV (F2) |
| `fieldHistory` | Yes, last 4 seasons | `slice(-4)` |
| `weedSeedbank` | Yes, decays with control/cover | 0–1 clamp |
| Compaction | Yes, `deepCompactionCarryover` clamps across day 365 | Advisory projection excluded, carryover settled |
| `infectionPressure` | Only while the stand exists | Harvest removes the stand; pathogen memory then flows through `fieldHistory` |
| Spray resistance | Yes, derived from completed work orders in order history | Resets same-mode streak at year boundaries but records persist |
| Lot moisture/grade/`storageLossPct` | Yes | Regraded in place; capped 0.95 |
| `pestContaminated` | Yes | Until paid bait |
| Wet-holding clock | Yes | Cleared only by drying/aeration |
| Receivables/liabilities/ledger | Yes | `postLedgerEntry` balances |

## Gap

A corn planting row with no yield produces no `unharvestedHistoryMarkers()` entry because
`UNHARVESTED_HISTORY_MARKERS` lists only pumpkin and dry bean. `unharvestedCarryoverFitnessFactor`
therefore returns exactly 1 for a corn successor, and `hasUnharvestedHistoryMarker` in the
scheduler carry-over only sees the published markers. The stand itself persists, but the
next-season consequence does not. Reported as F2.
