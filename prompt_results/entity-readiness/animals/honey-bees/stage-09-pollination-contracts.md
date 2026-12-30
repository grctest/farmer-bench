# Stage 9 — Pollination contracts and crop sensitivity

**Verdict: Fully functional (source-verified).**

Evidence class: `source-verified` only.

## Evidence matrix

| Gate | Evidence | Source symbol | Class |
|---|---|---|---|
| Exposed | `manage_bees` contract actions `offers`, `accept_contract`, `cancel_contract`, `inspect_contracts` (routed in `invokeApiaryTool`); `get_apiary_quality`; field offer surface | `tools/livestock/apiary.ts`, `registry-apiary-contracts.ts` | source-verified |
| Reachable | Offers derive from persisted field stand GDD (or the nectar-season fallback), filter pollination-sensitive crops, require live unreserved colonies and a binding field; accept requires a free offer, bounded `hiveCount`, a field binding and cash for the deposit (0 for internal service) | `registry-apiary-contracts.ts#pollinationOffers`, `manageApiaryContracts` | source-verified |
| Executed | Sensitivity: pumpkin 1; canola/sunflower/potato/alfalfa 0.5; soybean 0.25 (shared `POLLINATION_EFFECT_SENSITIVITY` / `CROP_POLLINATION`) | `engine/pollination-crops.ts` | source-verified |
| Executed | `pollinationFactor` = 1 + 0.15 × sensitivity × (2 × coverage × forage − 1), clamped to ±0.15 × sensitivity; `effectiveHives` sums populationShare × health × placementFactor | `engine/bees.ts#pollinationFactor`, `effectiveHives` | source-verified |
| Executed | Flowering tick (agronomy) and harvest completion both call `canonicalPollinationFactor` with the same hive + field-weather authority; harvest multiplies yield by `harvestPollinationValueFactor`; root crops capped at 1 | `engine/agronomy.ts`, `crop-completion-harvest.ts#harvestPollinationValueFactor` | source-verified |
| Executed | Contract settlement (night of `endDay`): delivered colonies need a field seam, a live stand, sensitivity > 0, matching crop, and recorded bloom overlap; fee factor = (1 − fallout dock) × forageScale × coverage × delivered-risk | `engine/bees.ts#createApiarySystem` | source-verified |
| Executed | Bloom-spray breach derived from persisted spray work orders (`contractBloomSpray`), not caller labels; spay at bloom adds `beekeeperFallout` (12-point standing hit, 0.25 fee dock) and a beekeeper complaint | `apiary-gates.ts#contractBloomSpray`, `apiary-quality.ts#beekeeperFallout`, `community.ts` | source-verified |
| Executed | `harvestBeeHazardFactor` also reduces crop pollination value when an insecticide was applied at flowering with foraging colonies | `crop-completion-harvest.ts` | source-verified |
| Executed | 45-day regrowth: `bloomBonusForField` returns dearth floor 0.3 inside `FORAGE_CUT_NECTAR_WINDOW_DAYS` after a cut, reaching nectar → health → mortality (stage 3) | `apiary-quality.ts`, `bees-winter-storage.ts` | source-verified |
| Effective | Internal contracts (`fieldId` on farm) are `direction: internal` and move no cash; rent-out contracts pay the calibrated fee (6500–9000, midpoint 7750 ±10% seeded bid) — 5000 catalog value is superseded by `pollinationOfferFeeCentsPerHive` | `engine/bees.ts#pollinationOfferFeeCentsPerHive`, `registry-apiary-contracts.ts` | source-verified |
| Settled | Deposits and refunds and settlement each once-keyed (`pollinationDepositOnceKey`, `…RefundOnceKey`, `…SettlementOnceKey`); contract fields recomputable and checked by `assertApiaryContracts` | `apiary-booking-fee.ts`, `invariants-livestock.ts#assertApiaryContracts` | source-verified |
| Observable | `apiaryAlerts`, observation pollination alerts, `inspect_contracts`, `get_apiary_quality` | `observe-alerts.ts`, `bees.ts#apiaryAlerts` | source-verified |

## Trace

Offer → accept (binds field seams) → flowering tick records `bloomOverlapDays`/`standFloweringDays` and applies `pollinationFactor` to yield → settlement `endDay` night derives `sprayEvidence` from work orders, prices feeFactor, posts once-keyed income or internal no-cash, updates standing, and the contract moves to `settled`. Winter loss cancels accepted contracts naming removed colonies and refunds the deposit once.

## Findings

- No advertised-capability-dead path found: the pollination service reaches crop yield via `canonicalPollinationFactor` at both flowering and harvest, and breaches produce a real 25% fee dock and a 12-point standing hit plus neighbour complaint.
- The `5000` catalog `pollination_fee_cents_per_colony` is not the live offer fee (calibrated 7750 ±10%); the catalog field is observation-only. Worth documenting so agents reading the catalog are not misled (Low, cross-referenced in findings).
- Note: a spray breach only counts when the spray work order actually applied inside the contract window (`contractBloomSpray`), so an undelivered pass does not count.
