# Stage 8 — Harvest timing: right, too early, too late

**Result: fully functional.** Evidence class: source-verified (static).

## Gate assessment

| Gate | Verdict | Basis |
|---|---|---|
| Exposed | pass | `get_field_status` publishes a 7-day predicted harvest moisture and drydown basis. |
| Reachable | pass | Stand mature in Sep 20–Oct 20 window; combine/header available. |
| Executed | pass | Moisture/loss helpers called by harvest completion and projection paths. |
| Effective | pass | Moisture-coupled loss, shatter, grade dock and shrink move realised yield/price. |
| Observable/recoverable | pass | Drydown forecast visible before booking combine; severe gate disclosed. |
| Settled/durable | pass | Lot moisture/grade persisted; settlement consumes them. |
| Repeatable/economical | pass (source) | Same seed reproduces forecast. |

## Complete trace

| Attribute | Current reality | Exact source symbol | Class |
|---|---|---|---|
| Public tool/action + schema | `get_field_status({field_ids})`, `harvest_field`/work order | `observability.ts:498–504,1189–1198`; `tools/registry-work-order-harvest.ts` | source-verified |
| Registration/availability | read tool phase `*`; harvest work order crop/horizon gated | `tools/registry.ts:1054–1088`; `registry-work-order-harvest.ts#harvestHorizonDaysForCrop` | source-verified |
| Handler | `predictedHarvestMoistureFor` builds 7-day forecast from grain profile + weather | `tools/registry/w3-read-tools.ts:135–194`; `observability.ts:1190` | source-verified |
| Engine mutation | harvest completion sets lot moisture/grade and applies moisture-coupled loss | `crop-completion.ts:1591`; `crop-completion-harvest.ts:807`; `observe-views.ts:3083` | source-verified |
| Scheduler/Night caller | maturity/drydown in tick systems; wet holding clocks at Night | `market-system.ts:528`; `drying.ts#advanceWetHoldingClocks` | source-verified |
| Persisted state/invariants | lot moisture/grade, stand stage persist; invariants per tick | `invariants.ts:127` | source-verified |
| Observation/alert | `predictedHarvestMoisture` (pct, horizonDays, basis, enablingTool), `moistureGates` for barley, `safeStorageMoisturePct` | `observability.ts:1190–1198,1836–1840`; `w3-read-tools.ts:155–165` | source-verified |
| Ledger/NAV settlement | `dryBeanDockCentsPerLb` (moisture>16 → 1¢, >18 → 3¢, >22 → refusal) via `settledLotPriceCents` | `crop-quality.ts:2244–2277`; `market-sale-paths.ts:665–680` | source-verified |
| Exact symbols | `estimateFieldHarvestMoisturePct`, `moistureCoupledHarvestLossPct`, `drydownMoisture`, `moistureDiscountCents` | `harvest-moisture.ts:30,373`; `harvest.ts:248,299` | source-verified |

## Evidence matrix

| Claim | Source symbol | Class | Status |
|---|---|---|---|
| Sep 20–Oct 20 window; field 16–22%, ideal 15–16%, safe 15% | `dry_bean.json:45–58`; `grain-handling.json:160–179` | committed-artifact + source-verified | pass |
| Early high moisture → drying bill/shrink/dock; late shatter/frost/mud | `harvest.ts#drydownMoisture:248`; `timing-curves.ts#shatterLossFactor`; `observe-views.ts:3080–3115` | source-verified | pass |
| `moistureCoupledHarvestLossPct` consumed at settlement/projection | `crop-completion-harvest.ts:807`; `crop-zone-commit.ts:605`; `observe-views.ts:3083` | source-verified | pass |
| Drydown forecast visible before booking combine | `observability.ts:1190–1198`; `w3-read-tools.ts#predictedHarvestMoistureFor:135` | source-verified | pass |
| `moistureDiscountCents` consumed at settlement | **No** — only call site is `harvest.ts:1028` (preview). Cash dock is `dryBeanDockCentsPerLb` via `settledLotPriceCents:665–680`. | source-verified | DB-06 (Low): outcome present, named helper is preview-only |
| Severe-moisture gate near 22% published and enforced | `grain-handling.json:169`; `crop-quality.ts#DRY_BEAN_SEVERE_MOISTURE_PCT:2244`, `#cropQualityRefusal:2340` | source-verified | pass |

## Findings / resolved
- DB-06 (Low) — preview-only `moistureDiscountCents`; cash dockage uses `dryBeanDockCentsPerLb`. See findings-and-fixes.md.
- No other findings; the cross-year/crop-scoped harvest-window gate is resolved in `registry-work-order-harvest.ts`.
