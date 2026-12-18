# Stage 6 — Postharvest interaction

**Verdict: Pass.** All rows `[source-verified]` unless marked `[committed-artifact]`.

The question here is whether the *raw lot's persisted quality and the installed line* feed the batch, rather than a caller label. Source-first: they do.

## Evidence matrix

| Gate | Status | Evidence / exact symbol | Class |
|---|---|---|---|
| Raw lot quality reaches the batch grade | Pass | `#postharvestProduceGrade` `postharvest.ts:107-126` caps by `storageQuality.storageLossPct`, `bruisePct`, `chillingPct`; invoked `:649-651` | source-verified |
| Florist lot keeps persisted flower truth | Pass | flower branch `:649-654` uses `lot.grade ?? lot.storageQuality?.flowerQuality?.grade ?? 'florist_c'` and copies `storageQuality` | source-verified |
| Line profile (not caller) supplies grade/premium/trim/capacity | Pass | `profile = POSTHARVEST_LINES[line.kind]` `:512`; premium `:617-626`, trim `:604`, capacity `:566-569`, grade ceiling `:651` | source-verified |
| Harvest-time grain grade derived from persisted measurements | Pass | `crop-quality.ts#harvestGradeForCrop` `:2738-2752`, `#publishedTestWeightBandForCrop` `:2669-2685`, `#settlementGradeCapForLot` `:2693-2730` | source-verified |
| No caller price/grade argument on the processing tool | Pass | handler reads only `lotId`/`lineId` `crop-animal-expansion.ts:116-117`; schema `[action,lineId,lotId]` | source-verified |
| Lineage retained on graded lot | Pass | `sourceLotId: lot.id` `:660`; `seedLotId` propagated when present `:655` | source-verified |
| Dated shelf life stamped from the line/stock state | Pass | `gradedShelfLifeDays: POSTHARVEST_GRADED_SHELF_LIFE_DAYS` `:658`, `gradedAtYearIndex/Day` `:656-657` | source-verified |
| Design intent / drift resolution | Pass | `lat.md/crop-operations.md:113`; PH-02/PH-04 resolved per prompt notes | committed-artifact |

## Complete trace

- **Public tool / action & exact schema:** `process_harvest_lot` (order 142, `field_work`, `M/A/E`, keys `[action, lineId, lotId]`); no `grade`, `priceCents`, `valueCents` or `quantity` key is read or admitted by the handler.
- **Registration & availability predicate:** single registration (`crop-animal-expansion.ts:103-133`); admitted by phase/domain; provider-visible.
- **Handler:** `processHarvestLot(state, lotId, lineId, state.clock)` with the two state-sourced ids only (`:114-119`).
- **Engine mutation:** `postharvest.ts#processHarvestLot` resolves `profile` from `line.kind` (`:512`), derives `valuePerKg = lot.valueCents / lotKg` (`:616`), `processedValue = valuePerKg * keptKg * (1 + premiumPct/100)` (`:617-619`), and grades via `postharvestProduceGrade(lot, profile.grade)` for produce or the persisted florist grade for flowers (`:649-654`). `postharvestProduceGrade` (`:107-126`): `loss = lot.storageQuality?.storageLossPct ?? 0`; `bruise = clamp((lot.bruisePct ?? 0)/100)`; `chill = clamp((lot.storageQuality?.chillingPct ?? 0)/100, 0, 0.3)`; `eff = max(loss, bruise, chill)` → `chilled`/`C`/`B`/`lineGrade`. Grain lots are graded at harvest by `harvestGradeForCrop` from persisted moisture/test weight/ceiling, with `publishedTestWeightBandForCrop` supplying the catalog band (`crop-quality.ts:2669-2685,2738-2752`).
- **Scheduler/Night caller:** none at intake; the postharvest grade stamp is consumed later by the Night write-down and every sale gate (stages 4–5).
- **Persisted state & invariants:** graded lot retains `sourceLotId`, optional `seedLotId`, flower `storageQuality`, and the four dated stamps (`:643-661`); `assertHistoryAndGradedLots` validates dated stamps (`lat.md/invariants.md` `[committed-artifact]`).
- **Observation / alert:** `get_postharvest_status` publishes each graded lot's age/shelf-life/spoiled/enabling tool; observation view publishes the same (`observe-views.ts:5869-5897`).
- **Ledger / NAV settlement:** the persisted `valueCents` (including premium) is what the sale settlement and NAV read; no caller label enters either.
- **Exact source symbol:** `postharvest.ts#postharvestProduceGrade`, `#processHarvestLot`; `crop-quality.ts#harvestGradeForCrop`, `#publishedTestWeightBandForCrop`, `#settlementGradeCapForLot`; `value-added-processing.ts#gradedLotSaleGate`.
- **Evidence class:** source-verified (design intent committed-artifact).

**Resolved since prior audit (PH-02/PH-04):** `[source-verified]` grade is stamped from persisted lot/crop state with no caller price argument (`postharvestProduceGrade:107-126`, `harvestGradeForCrop:crop-quality.ts:2738-2752`), so the old caller-grade/price drift does not exist in current source. Also `[source-verified]` the per-minute labour constant is no longer divided by 60 (`postharvest.ts:594-598`). See [findings-and-fixes.md](findings-and-fixes.md#resolved-since-prior-audit-do-not-re-report-as-open).
