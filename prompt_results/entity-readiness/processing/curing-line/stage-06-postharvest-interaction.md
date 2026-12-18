# Stage 6 — Postharvest interaction and raw quality at intake

Evidence frame: seed `1`, `standard` ruleset, default opening scenario, 365-day horizon (recorded, not executed). All current claims **source-verified**; doc intent **committed-artifact**; runtime **not re-probed**.

## Evidence matrix

| Gate | Result | Source symbol / line | Evidence class |
|---|---|---|---|
| Exposed | Pass (produce side) — `POSTHARVEST_LINES` includes `wash_pack`, `hydro_cooler`, `forced_air_cooler`, `grader_sizer`; `processHarvestLot` exists | `postharvest.ts#POSTHARVEST_LINES` `:46-102`, `#processHarvestLot` `:500-674` | source-verified |
| Applicability to curing | Pass with scoping note — `curing` accepts meat (`MEAT_INPUT_IDS`, aliases); postharvest crop lines act on crop harvest lots, not carcasses | `value-added-processing.ts:233-255`, `:138-151`; `postharvest.ts:500-554` | source-verified |
| Effective (produce grade) | Pass — PH-02/PH-04 resolved: grade derived from persisted lot/crop state | `postharvest.ts#postharvestProduceGrade` `:107-126`; `crop-quality.ts#harvestGradeForCrop` `:2738-2752` | source-verified |
| Raw quality reaches batch | **Partial** — expired graded lots are gated at intake, but the finished cured lot's grade is the static profile grade; source quality is not carried (F-01) | `value-added-processing.ts:903-908`, `:1112-1128` | source-verified |
| Dated postharvest window | Pass — graded crop lots carry a 7-day life; 7-day processing-day window constant exists and is used by the retention cap | `postharvest.ts#POSTHARVEST_PROCESSING_WINDOW_DAYS` `:184`, `#POSTHARVEST_GRADED_SHELF_LIFE_DAYS` `:199`, `:656-660`, `:319` | source-verified |
| Caller label proof | Pass — `grade`/`priceCents` keys echo as ignored; graded-lot gate reads persisted stamps | registry `:159-164`; value-added `:481-512` | source-verified |
| Settled/durable | Pass — graded lot value and stamps persisted once; lot cannot be re-graded | `postharvest.ts:519-535`, `:643-674` | source-verified |

**Verdict: Partial (F-01 High for the quality-to-finished-grade seam).**

## Complete trace

- **Public tool/action + schema.** Produce side: `process_harvest_lot` and `build_postharvest_line` in `crop-animal-expansion` (`lat.md/tool-catalog.md:160`); graded lots are recognised by `GRADED_LOT_ID_SUFFIX = '-GRADED'` (`value-added-processing.ts:406-411`). Curing intake: `process_value_added_batch` with `lineId`, `lotId`, `packaged` (stage 3), schema keys from `COMMON_TOOL_ARG_KEYS` (`input-schema-fallbacks.ts:1199-1278`).
- **Registration / availability predicate.** Postharvest tools are registered once in `cropAnimalExpansionToolEntries` (`lat.md/tool-catalog.md:160`); the batch tool is registered once at order `145.2`; neither gates on the other. `availableToolsForState` only affects `sell_product`, not these.
- **Handler.** `processHarvestLot(state, lotId, lineId, clock)` resolves the installed line and raw lot (`:506-515`), refuses an already-graded/processed lot (`:519-535`), and mints a `*-GRADED` lot with state-derived grade (`:643-661`). `processValueAddedBatch` then checks `isGradedLotId(source.id)` and refuses `EXPIRED_PRODUCT` via `gradedLotSettlementBlock` before any mutation (`:903-908`).
- **Engine mutation.** Produce side: capacity/labour/energy priced from state (`:566-603`), trim loss and value premium applied (`:604-626`), collision-checked graded id (`:630-638`), `grade = postharvestProduceGrade(lot, profile.grade)` or a persisted florist grade (`:649-651`), seven-day stamps `gradedAtYearIndex/gradedAtDay/gradedShelfLifeDays = 7` (`:656-660`). `postharvestProduceGrade` caps grade by persisted `storageLossPct`, `bruisePct` and `chillingPct` (`:107-126`) — PH-04 resolved. `harvestGradeForCrop` derives grade from moisture/test-weight/ceiling state inputs (`:2738-2752`) — PH-02 resolved. Curing side: `rawInputProductId` maps meat ids to `'meat'` (`:247-255`) and `MEAT_INPUT_IDS` (`:233-244`) admits `graded-carcass`, `beef`, `pork`, etc.; the output lot's `grade` is `profile.grade = 'cured'` for every non-flower source (`:1120-1125`), and `storageQuality` is copied only for flowers (`:1126-1128`).
- **Scheduler/Night caller.** Graded lots age via `advancePostharvestNight` (`labor-system.ts:535`); finished cured lots age via `advanceProcessingNight` (`:533`). Both are in the same Night pass.
- **Persisted state / invariants.** Graded stamps and `sourceLotId` live on the inventory lot (`:643-661`); finished lots carry `processedFromLotId` (`:1129`). `assertValueAddedState` and graded-lot invariant checks bound these seams (invariants-extra `:958-1009`, `assertHistoryAndGradedLots`).
- **Observation / alert.** `gradedLotSaleGate`/`gradedLotSettlementBlock` (`:481-545`) expose `EXPIRED_PRODUCT`/`WITHDRAWAL_ACTIVE` with recovery tools; `get_value_added_status` exposes finished-lot grade (`:242-299`); `valueAddedObservation.batches[].outputGrade` exposes the finished grade (observe-alerts `:2376-2379`).
- **Ledger / NAV settlement.** Graded-lot processing posts labour/energy and revalues inventory (`:594-619`); finished-lot processing posts transformation cost (value-added `:1086-1105`). No caller price enters either value.
- **Scoping note.** `POSTHARVEST_PROCESSING_WINDOW_DAYS = 7` (`:184`) bounds stale per-day postharvest capacity keys (`:319`), while postharvest graded lots carry a 7-day dated shelf life (`:199`, `:658`). Neither is a curing-line shelf life: curing uses the 90-day `shelfLifeDays` on its own batch (stage 4). The prompt's stage-6 ask is therefore satisfied on the produce path and *not* on the finished cured grade — that remaining gap is F-01.
