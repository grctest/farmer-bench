# Gate 10 — Repeatable and economical

**Verdict: Partially functional.** A second three-cut season terminates without a harness fault at
the code level (cut counters normalize, once-keys key by year, inventory/settlements persist), and
guard paths fail safely. Support-cost evidence is separate from economic viability. But the
year-boundary behaviour is economically wrong for a `stand_life_years: 1` crop (F11), the
missed-season carry-over is not recorded (F9), and the rollover assertion is not wired (F13).

## Repeatability and economics inventory

| Check | Source-derived result | Guard / fail-safe | Exact symbol | Evidence |
|---|---|---|---|---|
| Second three-cut season | `flowerCutCycleForYear` resets `cutsThisYear` at the new year; three windows re-open; once-key includes `yearIndex` so last year's settlement does not block this year's | booking + completion re-check; no arbitrary reset mid-year | `phenology.ts#flowerCutCycleForYear`, `flower-enterprise.ts:496,430-445` | source-verified |
| Stand life | **F11:** annual flower stand is not cleared at day 365 (only perennials expire), so year 1 can cut again without replanting despite `stand_life_years:1` | `assertFlowerCropContract` enforces the catalog value but no runtime expiry consumes it | `crop-completion.ts:1871-1895`, `catalog/crops.ts#assertFlowerCropContract:161-163` | source-verified |
| Missed season carry | **F9:** no field-history row without a harvest, so no `unharvested_sunflower_flowers` marker; successor fitness not haircut | floor 0.82 / 0.06 per marker exists but is unreachable for this crop | `field-history.ts#UNHARVESTED_HISTORY_MARKERS:689-693`, `#unharvestedCarryoverFitnessFactor:745-764` | source-verified |
| Rollover assertion | **F13:** `flowerDemandRolloverSnapshot` is exported but never called; `assertFlowerCutRolloverReplay` is module-local and only guards zoned cuts | no runtime failure on tampered settlement keys | `flower-enterprise.ts:765-790`, `crop-zones.ts:1137,1277` | source-verified |
| Guard fail-safe | out-of-window/fourth cut refused; no cooler queues order with stand intact; no crew refuses with notice; over-capacity `COOLER_FULL`; bushel lot refused; cull refused/disposed; duplicate settlement `ALREADY_SETTLED` | all refusals leave persisted state unchanged (or queue without minting) | `crop-completion.ts:1402-1541`, `storage.ts:1792-1806`, `flower-enterprise.ts:495-537` | source-verified |
| Support-cost separation | `flowerEnterpriseBudget` reports revenue, labour, cooler, packing, cullLoss with ledger/posting provenance; margin = revenue − cost; `flowerEnterpriseObservation` total equals the sum of per-crop stacks | allocation splits shared cooler cents deterministically and rows sum to the posted pool | `flower-enterprise.ts#flowerEnterpriseBudget:793-925`, `#allocateCents:290-319`, `#flowerEnterpriseObservation:927-968` | source-verified |
| Economic viability (catalog-derived) | 5,400 bunch/ac ceiling × 900¢ = 4,860,000¢ gross; realized per-lot value scaled by `qualityFactor × bookedHoursFactor` (0.75 at 1 ac); demand cap 120–480/crop/year means most output needs direct/cull channels | value factor clamped ≥0.35; cull haircut 0.65; disposal 25¢/bunch | `catalog/.../sunflower_flowers.json`, `crop-completion.ts:1581-1590`, `flower-enterprise.ts:430-445`, `grade-discounts.ts:63-66` | source-verified — no run executed |
| Repeat seeds / realism | Seeds `2`,`3` and `realism_v1` designated but not executed; zone/pollination seams verified statically | dispatcher idempotency via content hash | `tools.md#Dispatcher sessions` | committed-artifact |

## Gate tuple

- **Public tool/action + schema:** full season via `create_planting_work_order`, `manage_bees`, irrigation/fertilize, `create_harvest_work_order` ×3, `manage_storage action=hold_flowers`, `settle_florist_demand`/`sell_direct`, `end_day`/`reflect`.
- **Registration/availability:** domain/phase predicates as in Gate 1; dispatcher round budget and idempotency guard apply.
- **Handler:** engine settlement helpers; no auto-sale.
- **Engine mutation:** stand/counter/quality/inventory/settlement/ledger across both years.
- **Scheduler/Night caller:** Night agronomy, storage decay, cooler cost, enterprise notices.
- **Persisted state:** survives snapshots and rollover except the missing carry marker (F9).
- **Observation/alert:** season budget via `get_flower_enterprise_budget`; notices stable.
- **Recovery action:** terminate/replant, repair cooler, dispose cull.
- **Buyer/disposal gate:** grade/cap truth reused in year 2.
- **Ledger/NAV settlement:** once-keys keyed by year prevent cross-year double posting; NAV exceptions F7/F8.
- **Exact symbol:** `phenology.ts#flowerCutCycleForYear`, `flower-enterprise.ts#flowerEnterpriseBudget`/`#flowerDemandRolloverSnapshot`, `field-history.ts#UNHARVESTED_HISTORY_MARKERS`.
- **Evidence:** source-verified.

**Conclusion:** Repeatability is mechanically safe, but the one-year stand renewal (F11), absent
carry-over marker (F9) and unwired rollover assertion (F13) make the second season economically
incorrect and unverified. No harness fault is statically evident; runtime was not re-probed.
