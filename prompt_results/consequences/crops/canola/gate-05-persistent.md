# Gate 5 — Persistent (canola)

Verdict: **Pass with one finding** (source-derived; not re-probed).

Failed stands, seedbank, pathogen pressure, lot condition and debts survive phase, day and year boundaries. The one missing persistence seam is the named unharvested marker for canola (C2).

## Trace tuple

| Tuple field | Evidence |
|---|---|
| Public tool/action and schema | `terminate_crop`, `harvest_field`, `store_grain`, `end_day`, `borrow_operating_line`. |
| Registration and availability predicate | `TOOL_REGISTRY` / `availableToolsForState`. |
| Handler | terminate/harvest/storage/finance handlers. |
| Engine mutation | Year rollover `src/farmbench/engine/clock.ts#advancePhase:100-131` increments `yearIndex` and resets `day` to 1 without touching fields or inventory. Termination clears only `cropStand` (`src/farmbench/engine/crop-completion.ts:1778-1788`). Seedbank `src/farmbench/engine/soil.ts#advanceWeedSeedbank`; history `fieldHistory`. |
| Scheduler/Night caller | tick clock; market Night; scheduler. |
| Persisted state | `field.cropStand`, `fieldHistory` (4 seasons), `weedSeedbank`, `herbicideCarryover`, lot moisture/grade/`storageQuality`, ledger, obligations, receivables. |
| Observation/alert | carry-over notice (`observe-alerts.ts:1182` for markers that exist); field status. |
| Recovery action | harvest or terminate the standing crop; dry/aerate; sell/dispose; repay debt. |
| Buyer/disposal gate | Gate 8. |
| Ledger/NAV settlement | Gate 9. |
| Exact source symbol | See rows. |
| Evidence class | source-verified. |

## Year-boundary behaviour

| State | Day 365 → day 1 | Evidence |
|---|---|---|
| `cropStand` | **Kept.** No rollover code clears it; a mature canola stand stays mature (kill gates skip `mature`, `crop-kill-gates.ts:148`). Consequence: `plant_field` returns `FIELD_OCCUPIED` until harvest/termination (`registry-work-order-planting.ts:845-854`). | `clock.ts:100-131`; `crop-kill-gates.ts:140-148` |
| `fieldHistory` | Kept, bounded to four seasons (`field-history.ts:45`). | `field-history.ts` |
| `weedSeedbank`, `herbicideCarryover`, `compaction` | Kept; agronomy Night advances them. | `agronomy.ts`; `soil.ts` |
| Lot moisture/grade/`storageQuality` | Kept; Night shrink/regrade mutates in place. | `market-system.ts:649-775` |
| Ledger, obligations, receivables | Kept; year-scoped rows carry `yearIndex`. | `src/farmbench/engine/finance/*` |
| NAV | Re-derived from the same standing crop and lots (`scoring.ts#cropAssetValues:1463`). | `scoring.ts` |

## Finding

- **C2 (Medium)** — `UNHARVESTED_HISTORY_MARKERS` has no canola entry (`field-history.ts:689-694`), canola has no pathogen host group (`crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS:1652-1687`), so after `terminate_crop` clears an unharvested canola stand the next-season planting gets no unharvested-carryover fitness haircut (`unharvestedCarryoverFitnessFactor` returns 1, `field-history.ts:745-772`). Ordinary rotation pressure still applies.

## Notes

- An unharvested canola stand does not mint phantom inventory or a phantom N credit: no harvest completion means no lot and no legume credit (`crop-completion-harvest.ts:837-860`); termination banks nothing.
- A 730-day assertion is source-derived only; no run was executed.
