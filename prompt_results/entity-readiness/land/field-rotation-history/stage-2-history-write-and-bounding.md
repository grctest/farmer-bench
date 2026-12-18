# Stage 2 — History write and bounding (field history)

**Verdict: Partially functional** [source-verified]. The *effect* (one bounded row per harvest, per-zone mirror, four-season cap, dedup) is live, but the helpers named by the prompt are not the live writers — see FH-D. Runtime not re-probed.

## Gate classification

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | Writers are engine functions, not tools; reached through harvest/plant work orders. |
| Reachable | Pass | Harvest work orders bind a field/zone; whole-field completion calls `withFieldHistoryOncePerCropYear`. |
| Executed | Pass (via other writers) | `crop-completion.ts:1616`, `crop-completion-harvest.ts:391`, `crop-zone-commit.ts:1120` — but `withFieldAndZoneHistory`/`withZonedHistory` have no callers (FH-D). |
| Effective | Pass | One row per crop-year; merged field view refreshed at write. |
| Observable/recoverable | Pass (field-level) | `get_field_status` publishes last four entries; per-zone gap is FH-C. |
| Settled/durable | Pass | Cap/uniqueness live in `assertHistoryAndGradedLots`; cross-consistency gap FH-B. |
| Repeatable/economical | Pass (technical) | Repeat-cut guard and fifth-season drop verified as code paths. |

## Evidence matrix

| Claim | Source symbol | Class | Notes |
|---|---|---|---|
| `withFieldHistory` appends a dated entry, keeps last four | `field-history.ts:24-46` | source-verified | `.slice(-4)`; same-year replaced |
| `withFieldHistoryOncePerCropYear` prevents repeat rows | `field-history.ts:92-99`; callers `crop-completion.ts:1616`, `crop-operations.ts:1500` | source-verified | Key `(cropId, yearIndex)` |
| Whole-field harvest writes via `withFieldHistory` | `crop-completion-harvest.ts:390-391` | source-verified | Replaces record when same crop-year exists |
| Zoned harvest mirrors `zoneHistories` | `crop-zones.ts#appendZoneHistory:1489-1506`, `#zoneHistoryContributionsFromZones:1484`; `crop-zone-commit.ts#mirrorHarvestZoneHistories:242-255,1120`; `field-history.ts#withFieldZoneHistories:593-622` | source-verified | Resolves prior F-04 |
| `mergeFieldZoneHistoriesToField` rolls up without duplication | `field-history.ts:347-367` | source-verified | Latest record per year wins (Map by year), bounded to four |
| Fifth season drops the oldest | `field-history.ts:45`, `:314`, `:429`, `:615` | source-verified | Every writer uses `.slice(-4)`/`takeLast(...,4)` |
| `withZonedHistory` / `withFieldAndZoneHistory` record at harvest | `field-history.ts:290-316`, `:408-436` | source-verified | **No production caller** — FH-D |
| Zone creation seeds zone histories | `field-zones.ts:502-504` (`createFieldZones`) | source-verified | Uses `withFieldZoneHistories` + contributions |
| D/E commit folds prior crop hist into field | `crop-zone-commit.ts:228-234#mergePriorCropHistoriesToField` | source-verified | Writes only `fieldHistory` (FH-B cross-consistency gap) |

## Complete trace

- **Public tool/action & schema:** harvest/plant work-order tools (`schedule_harvest`/`manage_harvest` and zoned variants); `get_field_status` to read back. `get_zone_detail` has `zoneId` schema but does not disclose history (FH-C).
- **Registration & availability predicate:** work-order tools registered in `tools/registry/` with phase/domain gates; `TOOL_REGISTRY` single entries.
- **Handler:** `crop-completion.ts#applyHarvestCompletion` → `withFieldHistoryOncePerCropYear`; zoned: `crop-zone-commit.ts#harvestZone` → `appendZoneHistory` → `mirrorHarvestZoneHistories` → `withFieldZoneHistories`.
- **Engine mutation:** `FieldState.fieldHistory` and `FieldState.zoneHistories` arrays; both bounded to four.
- **Scheduler/Night caller:** harvest completion runs at work-order completion (D/E phases); no separate Night history writer.
- **Persisted state & invariants:** `invariants-extra.ts:2327-2375` enforces cap/order/uniqueness on both series (FH-B: no cross-check).
- **Observation/alert:** `get_field_status.fieldHistory` (`:1115-1121`).
- **Ledger/NAV settlement:** history feeds `refinedRotationQualityFactor`/`zonedRotationPenaltyFactor` (stage 6); no direct cash posting.
- **Exact source symbols:** `field-history.ts#withFieldHistory`, `#withFieldHistoryOncePerCropYear`, `#withZonedHistory`, `#withFieldAndZoneHistory`, `#withFieldZoneHistories`, `#mergeFieldZoneHistoriesToField`; `crop-zone-commit.ts#mirrorHarvestZoneHistories`.
