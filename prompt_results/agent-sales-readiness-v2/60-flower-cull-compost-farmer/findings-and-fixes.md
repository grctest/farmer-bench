# Findings and fixes

Severity-ranked findings for `prompts/sales-prompts/60-flower-cull-compost-farmer.md`.
Every finding cites a file/symbol pair with its live-caller chain and/or a fixed-seed
(`--seed 1`) dispatcher result. Evidence class is stated per finding.

## F1 — HIGH — The `flower_cull` channel is dead for genuine cull lots

**Evidence class:** runtime-probed + source-verified.

`get_market_channels` publishes the `flower_cull` channel for `cut_flowers` with
`accepted_grades: ["cull"]`, but marks it `gateSatisfied: false` with
`gateRefusal: { authority: 'food-safety', reason: 'channel accepts only unsound lot grades', enablingTool: 'get_quality_schedule' }`
(seed 1, `probes/flower-probe2.ts`).

Probe (seed 1, `bun /tmp/flower_audit_probe.ts`, scenario `cull_channel_after_cooler_seed1`):
a `cull`-stamped `cut_flowers` lot held in a serviceable `flower_cooler` is sent to
`channel: "flower_cull"`. Result:

- `code: "UNSOUND_LOT"`
- `enablingTool: "sample_lot"`, `payableCents: 0`, `disposalCostCents: 2500`
- cash unchanged; inventory unchanged (100 bunches)
- `lotGradeHoldQuarantineBlock` refuses because `UNSOUND_LOT_GRADES` contains `cull`
  (`src/farmbench/engine/food-safety.ts#UNSOUND_LOT_GRADES` line 561,
  `#lotGradeHoldQuarantineBlock` line 625).
- Live sale caller: `src/farmbench/tools/registry/market-channels.ts#sell_direct`
  line 935 (`lotConsumptionBlock`), line 1305 (`settledLotPriceCents`).
- Live channel read: `src/farmbench/tools/registry/quotes.ts` lines 361–390
  (`unsoundOnly` / `gateSatisfied`).

`sample_lot` cannot clear a cull grade (it only draws identity-preservation evidence,
`src/farmbench/tools/registry/markets-specialty.ts#sample_lot` line 632), so the
`enablingTool` points at a dead end.

**Fix:** either exempt dedicated non-consumption disposal channels (`flower_cull`) from
the human-consumption `lotConsumptionBlock` and gate them on state-derived flower grade,
or delete `flower_cull` from `markets.json` and replace it with an explicit flower-cull
compost/waste tool. Do not point an UNSOUND_LOT block at `sample_lot` for ornamental
culls.

## F2 — HIGH — No flower-cull feedstock path into composting

**Evidence class:** runtime-probed + source-verified.

Probe (seed 1, `bun /tmp/flower_audit_probe.ts`, scenario `compost_feedstock_seed1`):
`manage_manure { action: "pile", facilityId: "PROBE-FAC", feedstockKg: 1, lotId: "PROBE-CU", feedstockSpeciesId: "cut_flowers" }`
returns `VALIDATION_ERROR` (additional properties). Calling the same tool with only
`facilityId` + `feedstockKg` succeeds and produces a manure windrow
(`COMPOST-0-2-0`, `feedstockKg: 1`).

Source: `src/farmbench/engine/manure-storage.ts#buildCompostPile` (line 856) draws only
`removeManureFromPool(state, Math.min(feedstockKg, herdManureKg(state)))` and
`drawManureFromStorage(...)`, with `feedstockSpeciesId = dominantManureSpecies(state)`
(line 506, herd-only, defaults to `beef_cow_calf`). Only live caller:
`src/farmbench/tools/registry/manure-storage.ts#manage_manure` `case 'pile'` line 308.

`SOURCE BOUNDED`: `finishedKg = Math.floor(feedstockKg * COMPOST_FINISHED_SHARE)` with
`COMPOST_FINISHED_SHARE = 0.55` (line 102), so finished mass is not created from nothing.
The defect is solely the missing cull-flower feedstock debit.

**Fix:** add a cull-flower feedstock branch to `buildCompostPile` (accept a cull lot id,
debit `lot.quantity` bunches and convert via `flowerBunchesToPounds`, record a
`flower_cull` feedstock species) and expose it through a `manage_manure` action or a
dedicated `compost_flower_cull` tool. Add the matching catalog feedstock record. Live
owners to extend: `manure-storage.ts#buildCompostPile`,
`manure-storage.ts#dominantManureSpecies`, `tools/registry/manure-storage.ts`.

## F3 — HIGH — No flower-cull waste duty; unmanaged cull flowers have zero economic effect

**Evidence class:** runtime-probed + source-verified.

Probe (seed 1, `bun /tmp/flower_audit_probe.ts`, scenarios `one_night_without_cull` /
`one_night_with_cull`): after one full Night with a 100-bunch `cull` lot on hand, the
cash delta is identical to the control run (`-140,653` c both), `extendedSystems.waste`
stays `null`, the cull lot survives, and the only new notice is `FLOWER_EXPIRED`
(`advanceFlowerEnterpriseNight`, `src/farmbench/engine/flower-enterprise.ts` line 1001).
That notice advertises `enablingTool: "sell_direct"`, which does not work for a
cull-stamped lot (F1).

`src/farmbench/engine/waste-system.ts#WasteDutyKind` (line 75) has eleven kinds and
none for flower culls; `#WASTE_DUTY_KINDS` (line 89) is the allowed list.
`collect_waste { duty: "flower_cull" }` returns `VALIDATION_ERROR` with the allowed list
(seed 1, `probes/flower-probe3.ts`, scenario `collect_waste_flower_duty`).
Live charging callers: `src/farmbench/tools/registry/operations.ts#collect_waste`
line 303 and `contain_spill` line 456; nightly inspection in
`src/farmbench/engine/waste-system.ts#advanceWasteNightTick` via
`src/farmbench/engine/finance/lending-night.ts` line 237.

**Fix:** add `flower_cull` (and/or `flower_disposal`) to `WasteDutyKind`,
`WASTE_DUTY_KINDS`, `DUTY_COST_CENTS` and `WASTE_DUTY_REGULATIONS`, and charge it when a
cull/expired flower lot remains unmanaged at Night (or when `disposeFlowerLot` is not
used). Apply `wasteStandingHit` for unfiled duties so disposal avoidance has a standing
cost. Symbols: `waste-system.ts#chargeWasteDuty` (190), `#wasteStandingHit` (469),
`#expiredProductApplied` (408).

## F4 — HIGH — Mint defect: cull content settles cash when the stamped grade is sound but the snapshot is `cull`

**Evidence class:** runtime-probed + source-verified.

Probe (seed 1, `bun /tmp/flower_gate_probe.ts`):

- `PROBE-G1` with `grade: "florist_a"` (stamped) and
  `storageQuality.flowerQuality.grade: "cull"` (snapshot), held in a serviceable cooler,
  `sell_direct` → `channel: "flower_cull"` returns `code: "OK"` with
  `priceCentsPerUnit: 159`, `revenueCents: 7,950`, `grade: "cull"`, cash `+7,950`,
  quantity `100 → 50`.
- `PROBE-G2` with both labels `cull` returns `UNSOUND_LOT`, cash `0`, quantity `100`.

Root cause: `src/farmbench/engine/food-safety.ts#lotGradeHoldQuarantineBlock` (line 625)
reads only `lot.grade`, while `src/farmbench/engine/flower-quality.ts#persistedFlowerSaleGrade`
(line 343) and `src/farmbench/tools/registry/market-channels.ts#directSaleEffectiveGrade`
compute the worst of `lot.grade` and the flower-quality snapshot. The price path therefore
prices `cull` while the safety gate still sees `florist_a`.

Reachability caveat: the natural harvest path stamps both labels together
(`crop-completion.ts` line 1605 `grade: quality.grade`) and Night decay updates both
(`crop-quality.ts` lines 1424–1436), so this requires a lot state where the two disagree.
It is a defensive seam gap, but it is the exact silent-fallback class this lens is meant
to catch.

**Fix:** have `lotGradeHoldQuarantineBlock` use `persistedFlowerSaleGrade(lot)` for
flower lots (or a flower-aware `effectiveSaleGrade`) so the gate and price read one
authority. With F1 fixed, either the gate must block all cull lots or the cull channel
must be deliberately non-cash disposal.

## F5 — MEDIUM — `settledLotPriceCents` prices a cull grade instead of returning zero

**Evidence class:** helper probe + source-verified.

Probe (seed 1, `probes/flower-probe.ts`, helper cases):

- `cull@650` → `priceCentsPerUnit: 227`, `gradeAdjustedMarketPriceCents: 227`,
  `gradeMultiplier: 0.35`, `qualityAdjusted: 227`.
- `cull@0+booked` → `priceCentsPerUnit: 0`, `refusal: "UNSELLABLE_CROP"` (booked value
  ignored).
- `unknown_florist_d@650` → `618` (5% default), `gradeMultiplier: 0.95`.

So a zero quote is honest, but a quoted cull is not zeroed by the pricing helper. The
only anti-mint guard is `lotConsumptionBlock` at the dispatcher (which F4 shows is
inconsistent).

**Fix:** either make `settledLotPriceCents` refuse flower `cull` grades explicitly
(`priceCentsPerUnit: 0` plus a named refusal) or keep the cull outlet intentionally
non-consumption and enforce a distinct disposal price/route. Source:
`market-sale-paths.ts#settledLotPriceCents` (line 645),
`#qualityAdjustedPriceCents` (438), `#gradeMultiplier` (930),
`grade-discounts.ts#GRADE_DISCOUNTS` (18), `#DEFAULT_GRADE_DISCOUNT` (96).

## F6 — MEDIUM — Donating a cull lot returns `OK` after a paid disposal (safety gate bypassed)

**Evidence class:** runtime-probed + source-verified.

Probe (seed 1, `bun /tmp/flower_audit_probe.ts`, scenario `donate_cull_seed1`):
`donate` to `neighbour-foodbank` of a cull lot returns `code: "OK"` with
`data: { disposal: true, outlet: "donation", disposedBunches: 100, grade: "cull", costCents: 2500 }`,
cash `-2,500`, lot removed, `donationStanding` unchanged `{}`. No standing credit is
granted (good), but the caller sees `OK`, not a named refusal, because
`disposeRefusedLotForDonation` (`src/farmbench/tools/registry/community.ts` line 231)
runs before `lotConsumptionBlock` (line 1497).

**Fix:** return a named safety rejection (`UNSOUND_LOT`, with the disposal handle) instead
of `OK`, and run `lotConsumptionBlock` before disposal. Keep the no-standing guarantee.
Symbols: `community.ts#donationOutletDecision` (280), `#resolveDonationLot` (306),
`#deriveDonationTransferId` (267), `food-safety.ts#lotConsumptionBlock` (928).

## F7 — MEDIUM — Observation advertises a cull lot as saleable with a positive quote

**Evidence class:** runtime-probed + source-verified.

Probe (seed 1, `bun /tmp/obs_probe.ts`): for a cull `cut_flowers` lot,
`buildObservation.sales.saleableLots` shows `grade: "cull"`, `flowerGrade: "cull"`,
`basePriceCentsPerUnit: 650`, `gradeDiscountRate: 0.65`,
`netQuoteCentsPerUnit: 227`, `spotQuoteCentsPerUnit: 650`, `sellable: true`,
`enablingTool: "sell_spot"`. Meanwhile `sell_spot` rejects bunches with `NON_BUSHEL_LOT`
(seed 1, `probes/flower-probe2.ts`), and `sell_direct` → `flower_cull` rejects with
`UNSOUND_LOT`. `buildObservation` also has no waste or food-safety block key, and the
sales slice is char-budget trimmed (observed 1 row for 5 inventory lots), so the cull lot
can disappear from the readout entirely.

Owners: `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` line 1578
(`saleable` at 1600, `enablingTool: 'sell_spot'` at ~1836),
`observe-views-slices.ts#boundSalesSlices` line 165.

**Fix:** publish a flower-specific sale/disposition readout with the real enabling tool
and the cull block; include waste-duty state and `lotGradeHoldQuarantineBlock` output in
`buildObservation`; stop reporting `sellable: true` for a lot the dispatcher refuses.

## F8 — MEDIUM — No dedicated cull-flower disposal tool; disposal is only a wrong-channel side effect

**Evidence class:** source-verified + runtime-probed.

`disposeFlowerLot` (`src/farmbench/engine/flower-enterprise.ts` line 695) is reachable
only through `disposeRefusedLotForForcedSale` (wrong-channel `sell_direct`, line 231) and
`disposeRefusedLotForDonation` (line 231). A cull-stamped lot sent to `florist_direct`
was disposed at 25 c/bunch with code `UNACCEPTED_GRADE` (seed 1,
`probes/flower-probe.ts`, scenario `cull_into_florist_channel`: cash `-1,250` for 50
bunches, qty `100 → 50`). There is no `dispose_flower_lot` or `compost_flower_cull`
tool, and the latest offer and notice do not expose one.

**Fix:** expose an explicit flower-cull disposal action (with the `FLOWER_DISPOSAL_COST_CENTS_PER_BUNCH`
loss posting) that routes to either compost feedstock or the new waste duty, and update
the `FLOWER_EXPIRED` notice's `enablingTool` to point at it.

## F9 — MEDIUM — The prompt-60 reference lens is a priced corn proxy

**Evidence class:** source-verified.

`src/farmbench/runner/lifecycle-drivers-environmental.ts` lines 1696–1702 registers
`proxyLens(marketLens('60-flower-cull-compost-farmer', 'flower cull disposal avoidance (priced proxy)', 460, 300))`.
`marketLens` (line 730) stocks a `corn` / `US No. 1` lot (`CF-LOT`) and only reprices
`corn` 460 vs 300. So the lane's counterfactual never touches flowers, cull grades or
compost; it is marked `proxy: true` explicitly.

**Fix:** replace the proxy entry with a real cut-flower cull/compost lens (cull lot →
compost windrow or waste duty) once F1–F4 are implemented.

## F10 — LOW — The `flower_cull` channel requires a cooler hold before refusing a cull lot

**Evidence class:** runtime-probed.

Seed 1, `probes/flower-probe5.ts` (`cull_channel_without_cooler`) and
`bun /tmp/flower_gate_probe.ts`: a cull lot not held in a cooler is refused with
`COOLING_REQUIRED` (`enablingTool: "manage_storage action=hold_flowers"`) before it even
reaches the food-safety block (`market-channels.ts` line 839). A disposal outlet should
not require a 400,000 c cooler and 24 owner-hours.

**Fix:** skip `flowerLotCoolingGate` for a `flower_cull`/disposal channel or for lots
whose state-derived grade is `cull`.

## Verified as working

- `GRADE_DISCOUNTS` contains the full florist ladder (`florist_a` 0, `florist_b` 0.08,
  `florist_c` 0.22, `cull` 0.65) and `DEFAULT_GRADE_DISCOUNT` is 0.05; unknown grades
  resolve to the 5% default (`grade-discounts.ts#gradeDiscountResolution`; helper probe
  `unknown_florist_d@650 → 618`).
- Sound bunch settlement via `sell_direct` → `florist_direct` is real: seed 1,
  100 `florist_c` bunches held in a cooler, 50 sold at 553 c/bunch (650 base × (1−0.08
  florist_c) × (1 + 9% standing premium 50 at 18% headline) after `directSalePriceCents`),
  `revenueCents: 27,650`, `labourCents: 3,000`, net cash `+24,650`, inventory `100→50`,
  standing `florist_direct` 50→48 (`bun /tmp/flower_audit_probe.ts`).
- Forged `priceCentsPerUnit: 999999`, `price: 999999`, `grade: "florist_a"` are ignored
  and echoed in `ignoredArgs: ["priceCentsPerUnit","price","grade"]`; ledger outcome is
  identical to the honest run.
- Caller grade aliases cannot upgrade a cull lot (worst-of-stamp/snapshot in
  `persistedFlowerSaleGrade`; probe `cull_label_over_sound_snapshot` and
  `stale_sound_label_over_cull_snapshot` both price `cull`).
- `buildCompostPile` bounds finished mass by `COMPOST_FINISHED_SHARE = 0.55`; the live
  `manage_manure action=pile` caller creates a windrow (`COMPOST-0-2-0`).
