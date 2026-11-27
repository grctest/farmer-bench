# Stage 5 — Lean grading (minimum-input flower farmer)

**Stage verdict:** Not functional. Seed 1 (header only, **not executed**), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**.

**Scope:** `process_harvest_lot` with minimal or no `buildPostharvestLine`; whether a no-line path exists, whether grade is downgraded for skipped inputs, and whether the agent can still sell a positive-quantity graded lot.

## Evidence matrix

| Link | Current source (file#symbol:line) | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries:63` (`build_postharvest_line`, `process_harvest_lot`) | source-verified | Registered once. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts#exportToolSchemas:802`; `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor:881` | source-verified | `line_id`/`lot_id` admitted. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool:832` | source-verified | `UNKNOWN_ID` on missing line. |
| Handler | `src/farmbench/engine/postharvest.ts#buildPostharvestLine:293`, `#processHarvestLot:370` | source-verified | Line is mandatory: `line === undefined → UNKNOWN_ID:379-381`. |
| Engine mutation | `src/farmbench/engine/postharvest.ts:390-465` (kg conversion, trim, grade `A`, collision-checked graded id) | source-verified | Positive-quantity graded lot minted. |
| Scheduler / Night caller | `src/farmbench/engine/postharvest.ts#advancePostharvestNight:532` | source-verified | Night ages graded lots. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants-extra.ts#assertHistoryAndGradedLots:1910`; `src/farmbench/engine/postharvest.ts#pruneProcessedDays:235` | source-verified | Bounded day keys; dated stamps. |
| Observation | `src/farmbench/engine/observe-alerts.ts#postharvestAlerts:1448` | source-verified | — |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry:141`; `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents:123` | source-verified | Graded value priced from persisted lot. |

## Positive path

A positive-quantity graded lot is real for a catalog crop: `processHarvestLot:370` consumes a raw lot, converts units via `lotQuantityKg:166`, enforces capacity, and mints a collision-checked `*-GRADED` lot (`postharvest.ts:444-465`) whose value the sale path prices from persisted state (`settledLotPriceCents:123`).

## Negative / guard path

There is no no-line path: `processHarvestLot:370` returns `UNKNOWN_ID` when no installed line is found (`postharvest.ts:379-381`), so a lean farmer must still buy a capital line (`buildPostharvestLine:293`, capital `1,200,000`/`900,000`/`700,000`/`500,000` cents in `POSTHARVEST_LINES:29-71`). There is no flower grade downgrade for skipped inputs: every profile stamps grade `A` (`postharvest.ts:39,50,61`), and without a flower raw lot there is nothing to grade. The min/max "sell lower-grade bunches cheap" mechanic is therefore unimplemented.

## Findings

- **MF-04 (Critical):** no lean/no-line flower grade path; add a low-capital or no-line graded-lot path and a flower grade band at `src/farmbench/engine/postharvest.ts#processHarvestLot:370` and `#POSTHARVEST_LINES:29`.
- **MF-07 (High):** skipped inputs do not downgrade a flower grade — see [findings-and-fixes.md](findings-and-fixes.md).
