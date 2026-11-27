# Stage 7 — Growth and monitoring

**Gate result:** Exposed ✓ (generic stand reads) · Reachable ✗ · Executed ✗ · Effective ✗ · Observable ✗ · Settled ✗ · Repeatable ✗ → **Not functional** (SF-01, SF-04, SF-06, SF-10).

## Persona

Seed `1`, `standard`, default opening, 365-day horizon. **source-verified** current code; **committed-artifact** intent from `lat.md/crops.md#Crop development`. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol (file:line) | Evidence class | Gate |
|---|---|---|---|
| Stand creation seeds GDD, quality, uptake and a predicted flowering day | `phenology.ts#createCropStand:293-345` | source-verified | Executed ✓ (generic) |
| Daily advance folds climate/pollination into persisted quality history | `phenology.ts#advanceStandDayWithClimate`, `#effectiveGddForDay:915`, `#photoperiodFactor:871`, `#dailyQualityProduct`, `:575-596` | source-verified | Effective ✓ (generic) |
| Pollination status is observable for sensitive stands only | `observe-alerts.ts:2093`; `state/invariants.ts:908-931` | source-verified | Observable ✗ (SF-10) |
| No stem-quality outlook or bloom-date series for an ornamental stand | `observe-views.ts#projectFieldBlocks:1589,1624,1699` | source-verified | Observable ✗ |
| Oilseed stand proceeds to grain fill/mature, the wrong terminal path for stems | `STAGE_GDD_FRACTIONS:109-118`; `stageForGdd:374-388` | source-verified | Effective ✗ (SF-04) |
| No post-cut stand behavior for a cut-stem crop | `crop-completion.ts:2394`; perennial regrowth at `:1262-1283` (alfalfa only) | source-verified | Repeatable ✗ (SF-04) |

## Full trace

- **Public tool / action + schema.** `get_field_status`, `get_observation`, `scout_field`, `activate_work_order`; read handlers in `observability.ts:399` and `tools/registry/observe.ts#observeToolEntries`.
- **Registration / availability predicate.** `registry.ts:578,714,736`; observation is phase `*`; no ornamental stand exists.
- **Handler.** `observe-views.ts#projectFieldBlocks:1589`; stand data from `crop-completion.ts:2394` and `phenology.ts:293`.
- **Engine mutation.** `runTick:80-106` → `agronomy.ts:775` → `phenology.ts#advanceStandDayWithClimate`, persisting `gddAccrued`, `stage`, `qualityHistory`.
- **Scheduler / Night caller.** `tick.ts:26-43`; `bees.ts` Night pass reads `floweringFieldIds` for pollination-sensitive stands only.
- **Persisted state and invariants.** `stand.qualityHistory[].pollinationFactor` bounded 0.85–1.15 (`state/invariants.ts:908-931`); no flower record.
- **Observation / alert.** `buildObservation:2280` / `noticeEnablingTool:2309` have no flower bloom or stem code.
- **Ledger / NAV settlement.** `scoring.ts#cropValueCents` values existing growing stands; none for flowers.
- **Exact symbols.** `phenology.ts:109,293,348,374,575,871,915`; `crop-completion.ts:1262,2394`; `observe-views.ts:1589`; `observe-alerts.ts:2093`; `tick.ts:80`.

## Defects

SF-06 (High): no pollination response reaches an ornamental stand. SF-04 (Critical): no bloom cut stand behavior. SF-10 (Medium): no bloom/pollination/stem observability.
