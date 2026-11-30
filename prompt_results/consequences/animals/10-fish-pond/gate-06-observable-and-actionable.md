# Gate 6 — Observable and actionable

Status tools and alerts disclose cause, ids, progression, deadlines and an enabling tool before irreversible loss.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `get_fish_pond_status` publishes per-pond `healthPct`, `survivalPct`, `ration`, `growthDays`, `daysRemaining`, `harvestReady`, `waterLPerAcreDay`, `waterLToday`, season window and grade multipliers. | `src/farmbench/tools/registry/crop-animal-expansion.ts` lines 637-667; `src/farmbench/engine/animal-enterprises.ts#fishPondStatus` |
| Registration/availability predicate | Status tool phase `*`; `advance_aquaculture_night` public tool is `readOnly: true`, `previewOnly: true` and never mutates. | `src/farmbench/tools/registry.ts#TOOL_REGISTRY`; `src/farmbench/tools/registry/crop-animal-expansion.ts` lines 698-730 |
| Handler | Status maps all ponds through `fishPondStatus`; no hidden pond truth is omitted from the tool payload. | `src/farmbench/tools/registry/crop-animal-expansion.ts` lines 647-649 |
| Engine mutation | Night notices carry cause and pond id: delivered vs demand litres, "lost stock overnight", "needs care", "needs feed and water", "ready to harvest"; no notice has a deadline field. | `src/farmbench/engine/animal-enterprises.ts#advanceAquacultureNight` lines 579-600 |
| Scheduler/Night caller | State-derived pond alerts are produced in the observation pass: `pond:<id>:harvest_ready` → `harvest_fish_pond`, `pond:<id>:health` → `manage_fish_pond`. | `src/farmbench/engine/observe-alerts.ts` lines 1410-1433, `#salesAlertEnablingTool` line 2638 |
| Persisted state | `POND_*` notices persist with `day`, `yearIndex`, `phase`; the `ponds` observation view reads persisted `FishPondState`. | `src/farmbench/engine/observe-views.ts` line 3610; `src/farmbench/engine/observe.ts#NoticeObservation` |
| Observation/alert | `noticeEnablingTool(code)` maps `NOTICE_TOOL_BY_CODE`, which has **no** `POND_*` keys; the pond notices have ids `NOTICE-POND-...`, not `pond:...`, so they are "passive" and can be dropped when 100 actionable notices crowd them out. | `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` line 2616, `#NOTICE_TOOL_BY_CODE` line 2487 (not exported; read at source); `src/farmbench/engine/observe-views.ts#MAX_OBSERVED_NOTICES` line 26, notice filter lines 3445-3470 |
| Recovery action | Health <60 and harvest-ready alerts carry `enablingTool`; water-shortage and care-due notices do not. | `src/farmbench/engine/observe-alerts.ts` lines 1410-1433; `src/farmbench/engine/animal-enterprises.ts#advanceAquacultureNight` lines 581-600 |
| Buyer/disposal gate | `POND_HARVEST_READY` and the status `harvestReady` flag precede lot minting; sale refusal codes are not published as alerts. | `src/farmbench/engine/animal-enterprises.ts#fishPondStatus`, `#sellFish` |
| Ledger/NAV settlement | No observation discloses the posted disposal amount; the ledger/postings view exposes it separately. | `src/farmbench/engine/observe-views.ts` (postings view); `src/farmbench/engine/ledger.ts#postLedgerEntry` |

Cause, affected pond id and progression are observable in time through both channels, but two required properties are incomplete:

- **MISSING — `enablingTool` and deadline on `POND_WATER_SHORTAGE`, `POND_MORTALITY`, `POND_HEALTH_ALERT` and `POND_CARE_DUE` notices.** Only harvest-ready and health<60 have state-derived actionable alerts; water/care/mortality are passive notices subject to the 100-notice cap.
- **MISSING — an oxygen/aeration warning and a disease warning.**

Verdict: Partially functional
Evidence class: source-verified
