# Gate 5 — Persistent (oats)

**Gate requirement:** failed stand, seedbank, pathogen pressure, grain/straw lot
condition and debts survive documented boundaries (tick, phase, year rollover).

Identity: default audit identity; 730-day horizon for year-boundary claims.
Runtime not re-probed.

## Trace tuple

| Field | Evidence |
|---|---|
| Public tool/action and schema | `end_day` / `wake_in_days` (clock), `get_field_status`, `get_storage_status`, `get_nav_breakdown` |
| Registration and availability predicate | Read tools phase `*`; clock tools preview the advance `[source-verified]` |
| Handler | Dispatcher advances the clock; systems read `state.clock` `[source-verified: lat.md/tool-plumbing.md#clock]` |
| Engine mutation | No year-end stand reset; ordinal-based elapsed reads continue across the boundary `[source-verified]` |
| Scheduler/Night caller | All Night passes run every day including day 365/366 `[source-verified: src/farmbench/engine/clock.ts:99-131;
  src/farmbench/engine/market-system.ts]` |
| Persisted state | `CropStand`, field history (4 seasons), `weedSeedbank`, lots, `storageQuality`, wet clocks, ledger, obligations `[source-verified]` |
| Observation/alert | Field/history and storage readouts after rollover `[source-verified]` |
| Recovery action | Harvest/terminate stale stand; dry/sell lot; pay debt (Gate 7) |
| Buyer/disposal gate | Same gates after rollover `[source-verified]` |
| Ledger/NAV settlement | Inventory, obligations and NAV read the persisted state `[source-verified: lat.md/scoring.md]` |
| Evidence class | source-verified (no replay executed) |

## Boundary evidence

- **Clock.** `advancePhase` at day 365 returns `{yearIndex + 1, day: 1,
  phase: 'morning'}`; it carries no season-healing logic
  `[source-verified: src/farmbench/engine/clock.ts:99-131]`.
- **Failed stand.** A failed `CropStand` is ordinary persisted field state.
  Nothing deletes it at rollover; `plant_field` refuses the field until an
  explicit replant, so the failure persists into the next year
  `[source-verified: src/farmbench/tools/registry-work-order-planting.ts:845-885]`.
- **Unharvested mature stand.** The stand stays on the field across day 365;
  no harvest lot or cash is minted by the rollover itself
  `[source-verified: src/farmbench/engine/clock.ts:99-131;
  src/farmbench/engine/crop-completion-harvest.ts:1603-1666]`.
- **Seedbank and pathogen pressure.** `weedSeedbank` and the bounded
  `fieldHistory` are field state; `rotationPathogenPressure` reads the history
  tail across years `[source-verified: src/farmbench/engine/crop-quality.ts:
  1722-1749; src/farmbench/engine/field-history.ts#withFieldHistory]`.
- **Lot condition.** `wetHoldingHours`, `storageQuality.storedYearIndex/day`,
  grade and `coStoredMateRiskIndexes` are lot fields read by ordinal, so day
  366 continues day 365's accumulation instead of restarting it
  `[source-verified: src/farmbench/engine/market-system.ts:215-262;
  src/farmbench/engine/drying.ts:1607-1659]`.
- **Debts.** Ledger and obligations are core state; the finance Night pass
  posts and carries them every day `[source-verified: lat.md/finance-night.md;
  src/farmbench/engine/ledger.ts#postLedgerEntry]`.
- **Documented bounds.** Field history keeps four seasons, harvest summaries
  four crop years, and stored-quality loss caps at 0.95; older pressure is
  forgotten by design, not silently healed
  `[source-verified: src/farmbench/engine/harvest-summary.ts#HARVEST_SUMMARY_RETENTION_YEARS;
  src/farmbench/engine/crop-quality.ts:1510-1517]`.

## Oats-specific check

The oats harvest window is same-year (`year_offset 0`), so a 730-day claim is
about a stand or lot deliberately carried past its year, not about the catalog
window `[committed-artifact: src/farmbench/catalog/data/crops/oats.json;
source-verified: src/farmbench/engine/run-config.ts:94-109]`.

## Verdict

**Pass (source-derived).** Persisted stand, seedbank, pathogen pressure, lot
condition, wet clocks and debts survive the tick/phase/year boundary. The
unharvested-stand carry-over *pricing* is the one partial piece (F6). Replay at
day 365/730 was not executed, so this is not a runtime proof.
