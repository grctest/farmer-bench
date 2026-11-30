# Gate 02 — Immediate and stateful (grape vineyard block)

The first material effect changes persisted block care stamps, crop load, yield history, inventory, structure condition/resale, cash, or liability; notices alone never count.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Prune/thin stamp the block and post paid ledger lines immediately | `src/farmbench/engine/perennial-blocks.ts#pruneBlock`; `#thinFruit`; `#applyBlockWork` (labour debit + cash credit) |
| Registration/availability | Out-of-window and duplicate-year care rejected before any mutation | `PRECONDITION_FAILED` guards on window and `lastPruneYearIndex`/`lastThinYearIndex` |
| Handler | Harvest mints one `FRUIT-<fieldId>-<year>` lot with training-scaled book value | `src/farmbench/engine/perennial-blocks.ts#harvestBlock` (8,000 lb/ac at 80¢/lb × factor × training yield factor) |
| Engine mutation | Skipped bearing years write an explicit history marker, not silence | `src/farmbench/engine/perennial-blocks.ts#recordBlockSkippedYear`; `#backfillSkippedYears` (private backfill at harvest) |
| Scheduler/Night caller | Frost-injury stamp (when written) drags the factor immediately | `src/farmbench/engine/perennial-blocks.ts#recordBlockWinterInjury`; consumed in `#perennialBlockFactor` (up to ×0.5) |
| Persisted state | Advisory records never consume the year's real harvest slot | `src/farmbench/engine/perennial-blocks.ts#recordBlockYield` (advisory/real collision rules) |
| Observation/alert | Overdue prune/thin alerts persist with window, deadline, and tool | `src/farmbench/engine/perennial-blocks.ts#perennialBlockAlerts` (`perennial:prune:<fieldId>`, `perennial:thin:<fieldId>`) |
| Recovery action | Paid prune clears a persisted frost-injury stamp | `src/farmbench/engine/perennial-blocks.ts#pruneBlock` (clears `frostInjuryPct`) |
| Buyer/disposal gate | Refused-grade sale returns `QUALITY_REFUSED`; lot stays held | `src/farmbench/engine/perennial-blocks.ts#FRUIT_REFUSED_GRADES`; `#FRUIT_QUALITY_REFUSAL_CODE` |
| Ledger/NAV settlement | Establishment posts once with training cost factor; removal releases resale basis only | `src/farmbench/engine/perennial-blocks.ts#perennialBlockValueCents` (costFactor); `#removeBlock` (`salvageBasis: structure-resale`) |

Verdict: Pass

Evidence class: source-verified.
