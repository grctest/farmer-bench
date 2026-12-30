# Stage 08 — Harvest timing: right, too early, too late

## Scope checked

Jul 5–25 window; 14–18% typical field moisture, 12.5–13% ideal, 12–13% safe; 32 lb/bu;
16% severe gate; `estimateFieldHarvestMoisturePct`, `moistureCoupledHarvestLossPct`,
`drydownMoisture`, `moistureDiscountCents`, shatter/lodging loss; drydown forecast shown
before booking the combine.

## Evidence matrix

| Gate | Surface | Registration / availability | Handler / mutation | Persisted state | Observation / ledger | Source symbol | Class | Result |
|---|---|---|---|---|---|---|---|---|
| Harvest window | `harvest_field` | work-order harvest | `harvestWindowBlock` called, but returns null for oats (only `dry_bean`/`sugar_beet`/year-offset) | — | window published in `get_field_status` | `tools/harvest-gates.ts#harvestWindowBlock` | source-verified | **Defect F-01** |
| Field moisture model | harvest completion | — | `estimateHarvestMoisture` from profile 30–32 maturity, drydown, rewet, weather | lot `moisturePct` | `get_field_status` 7-day moisture forecast | `crop-completion.ts#estimateHarvestMoisture`, `harvest-moisture.ts#estimateFieldHarvestMoisturePct` | source-verified | Pass — uses oats profile |
| Drydown forecast | `get_field_status` | read-only | `drydown` block with rate band and projected dates | — | observation | `observe-views.ts:4648` | source-verified | Pass |
| Moisture-coupled loss | harvest completion | — | `moistureCoupledHarvestLossPct` (0.4/pt above safe, 0.5/pt below dry-shatter, 0.3/day delay) | lot qty | harvest summary | `harvest-moisture.ts#moistureCoupledHarvestLossPct` | source-verified | Pass |
| Shatter / lodging | harvest completion | — | `shatterLossFactor`, `standingShatterPct`, `lodgingStressFactor` | lot loss | harvest summary | `timing-curves.ts#shatterLossFactor`, `yield.ts#lodgingStressFactor` | source-verified | Pass |
| Test weight / grade | harvest completion | — | `grainTestWeightBand('oats')` → 32 lb/bu base; `harvestGradeForCrop`; 13% ceiling | lot `testWeight`, `grade` | lot readout | `crop-quality.ts#grainTestWeightBand`, `harvestGradeForCrop` | source-verified | Pass — 32 lb/bu not 56/60 |
| Severe moisture gate | sale outlets | every outlet | `assertLotSaleable` → 16% oats gate; `ELEVATOR_REJECTED` | lot moisture | enabling tool `manage_storage` | `engine/elevator.ts#assertLotSaleable` | source-verified | Pass |
| Moisture discount | settlement | — | profile drying fee/shrink fields are `null` for oats; `wetLotSettlementAdjustment` returns `unavailable` when rates absent | — | settlement readout | `market-sale-paths.ts#wetLotSettlementAdjustment` | source-verified | Partial — no elevator drying fee/shrink from profile |

## End-to-end trace

1. **Exposed** — `harvest_field` exists; `get_field_status` publishes the harvest window
   and 7-day moisture forecast; `get_crop_guide` publishes moisture bands.
2. **Reachable** — a mature, trafficable oats field can be booked; the agent can see
   moisture and drydown before committing.
3. **Executed** — harvest completion computes moisture from the exact oats profile
   (30–32% maturity, 14–18% typical, 12.5–13% ideal), drydown, weather, and applies
   shatter/delay losses.
4. **Effective** — harvesting too wet lowers grade/drydown cost; too late adds shatter
   and delay loss; the 32 lb/bu test weight drives grade bands, not a 56/60 default.
5. **Observable** — moisture, drydown, test weight, grade and loss shares are published
   in field status and the harvest explain block.
6. **Settled/durable** — moisture and grade persist on the lot and feed every outlet.
7. **Repeatable** — the same profile is used on replant/next year.

## Assessment

The moisture/grade model is live and 32 lb/bu-correct, but the Jul 5–25 window is
advisory for oats (F-01). Also the oats grain-handling profile leaves elevator drying
fee and shrink rates `null`, so an in-band 14–16% lot has no elevator drying charge from
the profile (F-01 areas). Those two are the meaningful harvest-timing gaps.
