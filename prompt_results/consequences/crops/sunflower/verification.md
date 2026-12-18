# Verification — sunflower

Run identity for every item: seed `1`, ruleset `standard`, opening `baseline`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365-day horizon (730 for year-boundary items), `realism_v1` for pollination/head-rot weather seams. Seeds `2` and `3` were not probed.

## Runtime probing status

**Not re-probed.** No operator authorization was given, so this audit ran no dispatcher probe, no test, no lint, no typecheck, no `lat check`, no full check chain and no live model provider. There is no runtime-probed evidence in this report. Every verdict is source-derived or committed-artifact. A source-derived calculation can prove a unit, window or valuation gap; it cannot prove that a dispatcher call succeeds.

A minimal probe that would settle the open runtime questions, if later authorized:

1. Fixed seed 1, standard ruleset, one field: plant sunflower in the optimal window with seed inventory and hives; advance to maturity; harvest; store; sell at spot and at `oil_crush`.
2. Record exact tool calls, the returned state hash and the lot/ledger fields before and after each call.
3. Repeat with the hives removed at flowering, then with hives added only at harvest, to measure the pollination timing.
4. Harvest a second field at 20% moisture and attempt `manage_storage action=dry_batch`, then `sell_spot`.

## Source anchors verified

| Claim | Source |
|---|---|
| Identity and units | `catalog/data/crops/sunflower.json`: GDD 6.7/38/1200, no vernalization, plant May 1–Jun 15 (opt May 10–30), harvest Oct 1–Nov 10, 2,200 lb/ac, 25¢/lb, 22,000 seeds/ac, typical final stand 0.9, N reference 50 lb/ac, flags `row_crop`,`stubble_crop`,`pollination_dependent`,`storage_sensitive`, `pollination_effect: fs25_boosted`, water peak `seed fill` |
| Catalog membership | `catalog/schemas.ts#CROP_IDS` includes `sunflower`; `catalog/crops.ts#SPECIALTY_CROP_IDS`, `#STORAGE_SENSITIVE_CROP_IDS` |
| Pollination is live | `engine/bees.ts#CROP_POLLINATION.sunflower = [0.5, 0.5]` (621) → `#pollinationFactor` (688) → `engine/agronomy-field-weather.ts#canonicalPollinationFactor` (8) → `engine/agronomy.ts:1403` and `engine/crop-completion-harvest.ts#harvestPollinationValueFactor` (217) → `#applyHarvestCompletion` (~1323), `engine/crop-zone-commit.ts:553` |
| Pound settlement | `engine/markets.ts#marketPriceUnit` (`sunflower: 'lb'`, 305–310); `#DEFAULT_PRICE_PROFILES.sunflower` 25 (375); `crop-completion.ts:1152` stand `yieldUnit`; `crop-completion-harvest.ts:1419` lot `unit: stand.yieldUnit`; `crop-quality.ts#oilseedLbPerBushel` (2609) = 30 |
| Shared Sclerotinia | `engine/pests.ts#PEST_PROFILES.dry_bean_sclerotinia` (`cropIds: ['dry_bean','sunflower']`, 490); `crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS` (1664–1666), `#ROTATION_INTERVAL_YEARS` (1685) |
| Oilseed self-heating | `storage-logistics.ts#SILO_HEATING_OILSEED_THRESHOLDS` 15% / 15 °C / 12 h (1058), `#siloHeatingRisk` (1039), `#SILO_HEATING_LOSS_RATE_PER_DAY` 0.002 (1130); `market-system.ts:665–690` applies the loss and notice |
| Storage-sensitive shrink | `drying.ts#STORAGE_SENSITIVE_SPOILAGE_MULTIPLIER` 1.25 (618) → `#grainNightShrinkLoss` (726) |
| Frost hardiness | `engine/weather.ts#FROST_CROP_HARDINESS_C.sunflower = 0` (64); `crop-kill-gates.ts#evaluateCropKillGates` |
| Header scope | `catalog/data/equipment.json`: `corn_header_8row` includes `sunflower`; `grain_header_20ft` does not |

## Source-derived arithmetic

| Check | Derivation | Result |
|---|---|---|
| Gross ceiling | 2,200 lb/ac × 25¢/lb | 55,000¢/ac |
| Specialty premium | 120¢/bu ÷ 30 lb/bu | 4¢/lb = 8,800¢/ac at ceiling |
| Contract fallback | 55,000 × 0.8 | 44,000¢/ac |
| Pollination band | 1 ± 0.15 × 0.5 | 0.925 .. 1.075 (±7.5%, ±4,125¢/ac) |
| Planting slope at Jun 15 | Jan DOY 166 − 140 = 26 late days × 0.005 | 0.87 |
| Final planting | Jan DOY 165 → run day 106 (Jun 14); catalog window ends run day 107 (Jun 15) | Jun 15 is `void_uninsured` ×0.7 |
| Combined late factor | 0.87 × 0.7 | 0.609 |
| Frost kill at flowering | hardiness 0 °C, frost floor −2.2 °C, slope 2.2 | factor 0 → stand killed |
| Standing shatter | 0.4%/day at the 20% basis | 12% at 30 d, 24% at 60 d |
| Bird exposure | 0.8%/day | 24% at 30 d, capped 30% at 37.5 d |
| Storage heating gate | >15% moisture, >15 °C, >12 h for oilseed | fires on a 18–25% harvest lot |
| Bin grade aging | US No. 1 → No. 2 at 60 d, No. 3 at 120 d, sample at 240 d; ×1.5 storage-sensitive | No. 2 at 40 d, No. 3 at 80 d, sample at 160 d |
| Moisture bands | `safe_storage_moisture_pct` max 10; `elevator_drying_gate_pct` 10; `elevator_severe_moisture_pct` 15; `gradeCeilingPct = min(15.5, 10)` | wet sunflower is capped and rejected early |

## Replay and year-boundary assertions

These are source-derived assertions to be checked by any authorized probe; none was executed.

1. **No stand reset at day 365/730.** `engine/clock.ts#advanceClock` increments `yearIndex`; `engine/crop-completion.ts#advanceFieldCrop` removes a stand only for an expired perennial. A search for `cropStand: undefined` writers found none for annual stands. Assert: the year-2 opening stand stage/GDD equals the year-1 close.
2. **No phantom pounds.** An unharvested stand writes no inventory lot and no cash. Assert: inventory count and cash are unchanged across the boundary with the stand intact.
3. **No double harvest.** The scheduler skips a `complete` order (`scheduler/index.ts:156`), the harvest lot id is derived from the order id, and the invariant uniqueness sweep rejects duplicate lot ids (`invariants.ts:1356, 1510`). Assert: a replayed completion call leaves inventory and the ledger unchanged.
4. **No double seed debit.** `effectData.seedSettled` gates the seed posting (`scheduler/index.ts:1440–1500`). Assert one `seed` debit per order.
5. **No hive double-post.** Deposit, refund and final settlement are once-keyed on the offer identity (`apiary-booking-fee.ts`). Assert one posting per key.
6. **Ledger/finance parity.** `assertStateInvariants` requires ledger cash to equal `finance.cashCents`. Assert after every sale, storage loss and replant.
7. **NAV continuity.** Year-2 opening NAV equals year-1 closing NAV; no reset posting exists.
8. **Storage condition persists.** A lot's `storageQuality`, grade, moisture, `birdDamagePct` and `refusalReason` are unchanged by the rollover itself; only Night passes change them.

## Explicit non-re-probed statements

- No dispatcher call was made; no tool result is quoted as runtime evidence.
- No test, lint, typecheck or `lat check` was run; no check-chain status is claimed.
- No model provider was called.
- Seed `1` only; seeds `2` and `3` were not run.
- The hived-vs-unhived comparison, the dry-bean-predecessor comparison and the pounds-vs-bushel settlement comparison are source-derived, not executed.

## Cross-check of the prior audit

The prior sunflower report is historical. Its F1 (unharvested marker) is still open and is now SF-6; its F2 (pollination alert) is partially resolved by `fieldDecisionProjection` (4053) with the alert half open; its F3 (contract-discounted settlement) is intentional and remains a documentation duty. No prior finding is treated as current proof.
