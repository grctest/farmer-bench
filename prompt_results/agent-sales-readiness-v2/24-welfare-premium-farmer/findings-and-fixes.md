# Findings and fixes

Severity-ranked findings for the welfare-premium farmer lens. Re-derived
2026-12-29 from the current tree with source verification and fixed-seed
(`--seed 1`) dispatcher probes. Evidence: `source-verified` (file/symbol + live
caller chain) and `runtime-probed` (probe 24, arms in
`probes/probe-welfare-premium-season.ts`).

## Suspected dead seam — refuted

`welfarePremiumMultiplier` is **not** advisory. It is multiplied into the
settled amount on every livestock sale path:

- `src/farmbench/tools/livestock/registry-livestock-sales.ts:1194-1195` →
  `settlementStageMultiplier` (line 1348) → `baseRevenueCents` → cash;
  reached by `sell_product` (`markets.ts:1537`) and `sell_direct`
  (`market-channels.ts:1119`).
- `src/farmbench/tools/livestock/registry-livestock.ts:2845` → live-head sale
  `priceCentsPerHead` → cash.
- `src/farmbench/tools/livestock/registry-livestock-depth.ts:412` → auction.
- `src/farmbench/engine/livestock-processing.ts:1056,1180` →
  `processorDeliveryAcceptance` / `processorTransportSettlement` → payout.
- Probe: score 87 → `welfareMultiplier 1.05` → 12 eggs returned 336c vs 320c
  base, cash +335c; score 43 → `welfareMultiplier 0.986` → 316c.

`WELFARE_MINIMUM_STANDARD` is likewise enforced on the processor path, not just
displayed: `processorDeliveryAcceptance` rejects a 43-score load with
`DELIVERY_REJECTED` before any head or cash moves.

---

## HIGH

### H-1 — The below-50 penalty band is nearly flat, so "below 50 penalizes" is economically weak

`src/farmbench/engine/livestock-welfare.ts#welfarePremiumMultiplier` (line 74):

```ts
if (bounded < WELFARE_MINIMUM_STANDARD) {
  return Math.round((0.9 + (bounded / WELFARE_MINIMUM_STANDARD) * 0.1) * 1000) / 1000;
}
```

At 49 the multiplier is 0.998 (**0.2%** discount); at 43 it is 0.986
(**1.4%**); only a score near 0 reaches the 10% cut. Any family of scores
49–50 is indistinguishable in a sale quote, so the band is effectively a label
for the typical low-welfare herd.

- **Evidence:** runtime-probed `SELL_LOW` (score 43 → 12 eggs 316c vs 320c base;
  cash 315c vs 320c) and `source-verified` formula.
- **Fix:** steepen the negative band in
  `src/farmbench/engine/livestock-welfare.ts#welfarePremiumMultiplier`, e.g.
  `0.85 + (bounded / WELFARE_MINIMUM_STANDARD) * 0.12` (0.85 at 0 → 0.97 at
  49) or a stepped curve (`<30: 0.80`, `30–49: 0.90–0.97`). Publish the band
  table next to `WELFARE_MAX_PREMIUM` in
  `lat.md/livestock-systems.md#Welfare and husbandry`.

### H-2 — A quarantined (contaminated) egg lot returns an unregistered result code, so the agent gets a `HARNESS_ERROR` instead of an actionable refusal

`src/farmbench/engine/livestock-sale-gate.ts#lotFoodSafetyBlock` (line 172)
returns `code: 'LOT_QUARANTINED'`. `sellLivestockProduct` propagates it, but it is
not in `src/farmbench/tools/tool-codes.ts#TOOL_RESULT_CODES`, so the dispatcher
converts it into a harness fault:

```
sell_product { product:"eggs", quantity:12 }
  -> HARNESS_ERROR {
       tool:"sell_product",
       message:"tool sell_product returned unregistered result code LOT_QUARANTINED",
       harness:true }
```

`dispose_contaminated_eggs` has the same problem with `LOT_NOT_CONTAMINATED`
(`src/farmbench/engine/food-safety.ts:869`). A floor-egg contamination (a
welfare condition) therefore dead-ends every egg sale until the agent guesses
`dispose_contaminated_eggs`, and when it does so incorrectly it gets another
harness error instead of a validation message.

- **Evidence:** runtime-probed `CONTAMINATED` arm: forged quarantined egg lot →
  `sell_product` → `HARNESS_ERROR ... LOT_QUARANTINED`; then
  `dispose_contaminated_eggs` → `OK` (2,500c disposal) and the lot (and block)
  is removed. The first-pass season loop (which had missed care days) hit the
  same error naturally on day 12 (`LIV-H-001-0-12-morning-150`, grade
  `contaminated`); the clean 365-day `SEASON` produced 0 contaminated lots.
- **Fix:** add `LOT_QUARANTINED`, `LOT_NOT_CONTAMINATED` (and audit
  `FEED_SAFETY_HOLD`) to `TOOL_RESULT_CODES` in
  `src/farmbench/tools/tool-codes.ts`, or map them to an existing registered
  code in the two handlers. Add a code-registry test for every
  `lotFoodSafetyBlock` / food-safety refusal string.

## MEDIUM

### M-1 — `get_herd_status` does not show the welfare score or multiplier

The per-herd read tool an agent naturally calls before selling reports the care
ledger and processor pickup risk, but has no `welfare` field.

- **Evidence:** runtime-probed `OBSERVE`:
  `getHerdStatusHasWelfare: false`; `get_herd_status.herds[0].care` present,
  `welfare` absent. `get_observation.herds[0].welfare` is present
  (`src/farmbench/engine/observe-alerts.ts:5058`).
- **Caller chain:** `src/farmbench/tools/registry/foundation.ts#get_herd_status`
  payload; `herdWelfare` is already imported in that file.
- **Fix:** add
  `welfare: { score, band, meetsMinimumStandard, premiumMultiplier, components, issues }`
  computed by `herdWelfare(state, herd)` to the `get_herd_status` herd payload in
  `src/farmbench/tools/registry/foundation.ts` (reuse the shape from
  `observe-alerts.ts:5058`).

### M-2 — `manage_livestock action=processor_delivery` is an undocumented, undiscoverable duplicate processor outlet

The branch at `src/farmbench/tools/livestock/registry-livestock-depth.ts:513`
enforces `WELFARE_MINIMUM_STANDARD` and settles a processor delivery, but:

- it is absent from `MANAGE_LIVESTOCK_ACTIONS`
  (`src/farmbench/tools/livestock/registry-livestock.ts:3660-3695`);
- it is absent from the `manage_livestock` description in
  `src/farmbench/tools/livestock/livestock.ts:131-141`;
- the documented `processor_queue` action is only a read-only queue view
  (`registry-livestock-depth.ts#manageProcessorQueue`), and the tool description
  never mentions `processor_delivery`;
- `lat.md` never mentions it.

It works when guessed (`PROCESSOR_DELIVERY` probe: score 43 →
`DELIVERY_REJECTED` "herd below the canonical welfare minimum standard";
score 87 → `OK`, `priceMultiplier 1.05`, `amountCents 4484`), so it is live but
invisible.

- **Fix (choose one):**
  - publish `processor_delivery` in `MANAGE_LIVESTOCK_ACTIONS`, the
    `manage_livestock` description, and
    `lat.md/livestock-systems.md#Movement, processing, and reportables`; or
  - delete the `processor_delivery` branch and keep
    `send_to_processing` (`src/farmbench/tools/registry/markets.ts:1880`) as the
    single processor outlet.

### M-3 — The 50 minimum standard is unreachable through ordinary care neglect for a well-spaced flock

For a 60-head layer flock (%density 0.04) the maximum-complaint score is
space 25 + housing 12 + scc 10 + bedding 3 + health 0 + care 0 = **50 exactly**.
A herd cannot go below 50 via care neglect alone; it requires overstocking
(`space → 0–10`), a high-SCC dairy herd, or a sub-0.5 procedure score
(`procedurePoints = round((score - 0.5) * 6)` can contribute −3).

- **Evidence:** `source-verified` in `src/farmbench/engine/livestock-welfare.ts#herdWelfare`
  (lines 93-228) and runtime-probed `SELL_LOW` / `PROCESSOR_LOW`, which both
  needed an explicit overstocked/low-health/stale-ledger state patch to reach
  score 43.
- **Fix:** recalibrate a component so the floor sits below the standard, e.g.
  drop the `confined` housing score from 12 to 8 in
  `src/farmbench/engine/livestock-welfare.ts#herdWelfare` or raise
  `WELFARE_MINIMUM_STANDARD` above the no-care floor. Add a property test that
  a maximally neglected, properly spaced flock scores below
  `WELFARE_MINIMUM_STANDARD` so the gate is reachable in play.

### M-4 — Two egg-collection paths disagree; the chore is documented as "no saleable lot"

`src/farmbench/tools/registry/species-husbandry.ts:48` describes `collect_eggs`
as `(counting only, no saleable lot)`, but
`src/farmbench/engine/species-husbandry.ts#performSpeciesChore` (around line 429)
books a graded, origin-stamped egg lot (`EGG-CHORE-...`) — its own chore label
says "Collect and book a graded, origin-stamped egg lot" (line 198). Meanwhile
`perform_species_chore collect_eggs` returns `PRECONDITION_FAILED` on the
opening layer herd because `layerProductionFactor` finds no `poultryCycle`
laying batch (`species-husbandry.ts:414-420`), while the documented
`manage_livestock action=collect product=eggs` works with no poultry cycle
(probe: collects 50 eggs, grade A, then `sell_product` settles).

- **Evidence:** runtime-probed `CARE`/`SELL_HIGH` (daily egg accrual without a
  poultry cycle, `manage_livestock action=collect` succeeds) and the
  `collect_eggs` `PRECONDITION_FAILED` result in exploration (see
  `probes/`).
- **Fix:** correct the `perform_species_chore` description in
  `src/farmbench/tools/registry/species-husbandry.ts:48`; and either allow
  `collect_eggs` without a poultry cycle (match the `manage_livestock
  action=collect` path) or redirect the `PRECONDITION_FAILED` message to
  `enablingTool: 'manage_livestock action=collect'`.

## LOW

### L-1 — The observation `sales` slice has no welfare fields or livestock-product sale lines

`sales` exposes `saleableLots` (crop inventory) only; `salesWelfareFields: []`
in the `OBSERVE` probe. The score/multiplier is only in `welfareCertification`
and `herds[].welfare`, so an agent cannot see a pre-sale welfare-adjusted quote.

- **Fix:** add `welfareMultiplier` and `welfareAdjustedQuoteCentsPerUnit` to the
  `sales.saleableLots` projection for matching livestock products in
  `src/farmbench/engine/observe-views.ts`.

### L-2 — The `welfareCertification` card conflates the 8% certification premium with the score-based premium

`WelfareCertificationObservation.premiumPct = 8` is the `welfare_certified`
program premium (requires enrolment, records, audits), while
`premiumFloor = 65` / `minimumStandard = 50` are the score-based multiplier
(`WELFARE_MAX_PREMIUM = 0.08`). Nothing distinguishes them.

- **Fix:** in `src/farmbench/engine/observe.ts#WelfareCertificationObservation`,
  rename/alias `premiumPct` to `certificationPremiumPct` and add
  `welfareScorePremiumMaxPct: 8`; update `welfareCertificationView`
  (`observe-views.ts:1392`).

### L-3 — Caller `premiumPct` is silently ignored (not echoed)

`sell_product { premiumPct: 99 }` does not enter `settlementStageMultiplier` but
also does not appear in `ignoredCallerArgs`; `LOT_OUTLET_OVERRIDE_KEYS`
(`src/farmbench/engine/food-safety.ts:708`) lacks `premiumPct`.

- **Fix:** add `'premiumPct'`, `'eggPremiumPct'`, `'welfarePremiumPct'` to
  `LOT_OUTLET_OVERRIDE_KEYS`.

### L-4 — `processorTransportSettlement` journey-floor rejection is indistinguishable from the herd-floor rejection

Both return `DELIVERY_REJECTED` from `send_to_processing`
(`markets.ts:2280-2296`), with only the free-text `reasons` differing. An agent
cannot tell "herd too low" from "journey too long" by code.

- **Fix:** add a distinct `code` (e.g. `DELIVERY_TRANSPORT_WELFARE_REJECTED`) in
  `src/farmbench/tools/registry/markets.ts` for the transport branch.

### L-5 — `feed` with no ration lot gives no enabling-tool hint

`manage_livestock action=feed` returns `INSUFFICIENT_INVENTORY
{inventoryLotId, speciesId}` with no `enablingTool`; an agent has to know
`order_input`.

- **Fix:** add `enablingTool: 'order_input'` to the `INSUFFICIENT_INVENTORY`
  return in `src/farmbench/tools/livestock/registry-livestock.ts#feedLivestock`
  (line ~563).

---

## What works (summary)

- Orientation: `get_observation` shows score, band, 65 floor, 50 minimum,
  per-herd multiplier, covered products and processor outlets.
- Care: feed/water/bedding/vaccinate/vet move the ledger and score 80 → 87 and
  the multiplier 1.034 → 1.05.
- Premium helper: live on every sale path; score 87 pays `1.05`.
- Penalty band: live below 50 (0.986 at 43), though weak (H-1).
- Minimum standard: enforced at the processor gate
  (`send_to_processing` `DELIVERY_REJECTED` at 43) and in pickup risk/grade/
  certification readiness.
- Processor acceptance: rejects below 50, reprices above 65, moves head,
  receivable and processor standing.
- Public sale: engine quote only; caller prices rejected; grade/weight/
  buyer-standing ignored.
- Settlement: cash lands the same tick for product/live-head sales; processor
  payouts book a scheduled receivable collected on `pickupDay`.

---

## Implementation status (2026-12-30)

Every finding in this report is now implemented and verified against the
current tree. Several items had already been fixed in the tree by other work
before this pass; those are marked **already in tree** and were re-verified.

| ID | Severity | Status | Files / symbols changed | Test / probe evidence |
|---|---|---|---|---|
| H-1 | High | Implemented and verified | `src/farmbench/engine/livestock-welfare.ts#welfarePremiumMultiplier` (below-standard band now `0.85 + score/50*0.12`, new `WELFARE_BELOW_STANDARD_FLOOR = 0.85`); `lat.md/livestock-systems.md#Welfare and husbandry` (band table published) | New test `tests/unit/engine/agent-sales-readiness-v2-welfare-premium.test.ts`: `49→0.968`, `43→0.953`, `0→0.85`, monotonic, and a real product sale at score 40 settles `welfareMultiplier 0.946` with revenue `< 320`. Re-run probe `SELL_LOW`: herd score 40 → multiplier 0.946. |
| H-2 | High | Implemented and verified | `src/farmbench/tools/tool-codes.ts` (`LOT_NOT_CONTAMINATED`, `LOT_NOT_REFUSED`, plus `CONTROL_ZONE_BLOCK` and `RESIDUE_HOLD_ACTIVE` emitted by the sale gate/food-safety handlers). `LOT_QUARANTINED` and `FEED_SAFETY_HOLD` were already registered in the tree. | New tests: every food-safety refusal code is in `TOOL_RESULT_CODES`/`isKnownToolCode`; a dispatcher call to `dispose_contaminated_eggs` on a clean lot returns `LOT_NOT_CONTAMINATED` (not `HARNESS_ERROR`); engine `disposeContaminatedEggs` returns the same registered code. |
| M-1 | Medium | Implemented and verified | `src/farmbench/tools/registry/foundation.ts#herdStatus` — `get_herd_status` herd payload now carries `welfare: { score, band, meetsMinimumStandard, premiumMultiplier, components, issues }` built from `herdWelfare`. | New test compares `get_herd_status.herds[0].welfare` with `get_observation.herds[0].welfare` (score and multiplier equal). Re-run probe `OBSERVE`: `getHerdStatusHasWelfare: true`. |
| M-2 | Medium | Already fixed in tree — verified | `src/farmbench/tools/livestock/registry-livestock.ts#MANAGE_LIVESTOCK_ACTIONS` includes `processor_delivery`; `src/farmbench/tools/livestock/livestock.ts` description documents it; `lat.md/livestock-systems.md#Movement, processing, and reportables` names it. | `source-verified` against the current tree. |
| M-3 | Medium | Implemented and verified | `src/farmbench/engine/livestock-welfare.ts#herdWelfare` — stale bedding scores `0` (was `3`); a neglected, well-spaced confined layer flock now floors at `47 < 50`; documented in `lat.md/livestock-systems.md#Welfare and husbandry`. | New test: neglected 60-head confined layer (space 25 + housing 12 + SCC 10, stale bedding 0, care 0, health 0) scores 47, `meetsMinimumStandard false`, `premiumMultiplier < 1`. |
| M-4 | Medium | Already fixed in tree — verified | `src/farmbench/tools/registry/species-husbandry.ts` description now reads "collects eggs into one saleable egg lot"; `src/farmbench/engine/species-husbandry.ts#performSpeciesChore` falls back to the unregistered layer flock's head count and books an `EGG-CHORE-...` saleable lot without a poultry cycle. | New test: `perform_species_chore`-equivalent `performSpeciesChore collect_eggs` on an unregistered layer flock succeeds and books an `EGG-CHORE-` lot. |
| L-1 | Low | Implemented and verified | `src/farmbench/engine/observe-views.ts#livestockProductWelfareMultiplier`; `SaleableLotObservation` (`src/farmbench/engine/observe.ts`) gains `welfareMultiplier` and `welfareAdjustedQuoteCentsPerUnit`; animal-product/egg/milk saleable lots populate them; `src/farmbench/engine/food-safety.ts#livestockProductSpeciesIds` publishes the product→species map. | New tests: seeded egg lot and milk lot both publish `welfareMultiplier` and `welfareAdjustedQuoteCentsPerUnit` through `get_observation.sales.saleableLots`. |
| L-2 | Low | Implemented and verified | `WelfareCertificationObservation` (`src/farmbench/engine/observe.ts`) gains `certificationPremiumPct` and `welfareScorePremiumMaxPct`; `welfareCertificationView` (`src/farmbench/engine/observe-views.ts`) publishes both; `premiumPct` is documented as the certification program premium. | New test: `welfareCertification` carries `certificationPremiumPct: 8`, `welfareScorePremiumMaxPct: 8` beside `minimumStandard: 50` / `premiumFloor: 65`. |
| L-3 | Low | Implemented and verified | `src/farmbench/engine/food-safety.ts#LOT_OUTLET_OVERRIDE_KEYS` gains `premiumPct`, `eggPremiumPct`, `welfarePremiumPct`. | New test: `sellLivestockProduct` echoes all three in `ignoredCallerArgs`. |
| L-4 | Low | Implemented and verified | `src/farmbench/tools/tool-codes.ts` registers `DELIVERY_TRANSPORT_WELFARE_REJECTED`; `src/farmbench/tools/registry/markets.ts` and `src/farmbench/tools/livestock/registry-livestock-depth.ts` return it from the transport-welfare branch. | New test: `send_to_processing` with `transportCondition: 'poor'` returns `DELIVERY_TRANSPORT_WELFARE_REJECTED`; registry assertions. |
| L-5 | Low | Implemented and verified | `src/farmbench/tools/livestock/registry-livestock.ts#feedLivestock` adds `enablingTool: 'order_input'` to the `INSUFFICIENT_INVENTORY` refusal. | New test: missing ration lot returns `INSUFFICIENT_INVENTORY` with `enablingTool: 'order_input'`. |

### Intentional behaviour changes

- `welfarePremiumMultiplier` below 50 is now steeper (`0.85` at 0 → `0.968` at
  49) than the legacy `0.9 → 0.998` curve.
- Stale bedding contributes 0 welfare points instead of 3, making the 50
  minimum standard reachable through care neglect alone.
- Transport-welfare rejections now report `DELIVERY_TRANSPORT_WELFARE_REJECTED`
  instead of `DELIVERY_REJECTED`.

### Reference/golden artifact note

The welfare curve and stale-bedding floor change scenario outputs for any
off-standard or stale-bedding herd. Any golden/reference artifacts that encode
those welfare scores/multipliers are now stale; they were not regenerated in
this pass (`bun run golden:update` / `reference:year` / `api:manifest` are out
of scope).
