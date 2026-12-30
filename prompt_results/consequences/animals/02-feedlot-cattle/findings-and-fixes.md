# Findings and fixes

Re-derived on 2026-12-29 from the current tree for
`prompts/consequences/animals/02-feedlot-cattle.md`.
Evidence class: `source-verified` for every finding (no runtime probe).

## Resolved since prior audit

The prior `prompt_results/consequences/animals/02-feedlot-cattle/` pass (2026-12-28)
reported six findings plus two anchor resolutions. Re-checking current source:

| Prior id | Prior claim | Current status | Current evidence |
|---|---|---|---|
| Prior anchor A | `scenario.ts#LIVESTOCK` "not exported" | **Still open, non-defect.** `LIVESTOCK` is a module-internal `const` consumed by `buildStartingState`; the prompt cites it as a source anchor, not an export contract. | `source-verified` |
| Prior anchor B | `livestock-reserves.ts#allocateSequentialShares` "no reference in src" | **Still resolved / non-defect.** It is a deprecated alias (`export const allocateSequentialShares = allocateProportionalShares`, line 575); the canonical `allocateProportionalShares` is called from `rollupCohortsHungerThirst` (line 706). | `source-verified` |
| Prior F-01 | `rehome_livestock` exits head without consuming the sale gate | **Still open.** `src/farmbench/tools/registry/animal-care.ts` `rehome_livestock.invoke` (order 94) has no `liveHeadSaleGateBlock` / `livestockSaleGate` call; it pays, calls `removeHead` and `recordLivestockWriteOff` directly. | `source-verified` |
| Prior F-02 | Late-sale feed-waste haircut never armed for feedlot | **Still open.** `src/farmbench/engine/livestock-sale-gate.ts:824` sets `lateSaleFeedWaste` only inside the `herd.speciesId === 'broiler'` block; feedlot returns no `lateSaleFeedWaste`. | `source-verified` |
| Prior F-03 | Pen condition / ammonia / bedding decay is opt-in only | **Still open.** The only writer of `beddingConditionPct` decay is `advancePredationNight` (`predation.ts`), which `continue`s when `herd.predation === undefined`; `buy_livestock` never seeds `predation`. `penConditionPct` defaults to 90 (clean) and `ammoniaPpmForHerd` to 0. | `source-verified` |
| Prior F-04 | No cross-pen shared bunk / water / equipment coupling | **Still open.** `advanceAnimalsSeir` reads only `penPressure[cohortId]` (pen isolation); the only cross-herd term is `neighbourIntroductionMultiplier`. `herdSharesWaterWith` requires a shared `paddockId`. | `source-verified` |
| Prior F-05 | `process_livestock` defaults an unweighed feedlot to 500 kg | **Still open.** `process_livestock` computes `avgWeightKg = cohortMeanWeightKg ?? herd.avgWeightKg ?? DEFAULT_CULL_WEIGHT_KG[herd.speciesId] ?? 0` (`DEFAULT_CULL_WEIGHT_KG.feedlot = 500`); no `VALIDATION_ERROR` "carcass weight is unknown" gate (which `send_to_processing` does have). | `source-verified` |
| Prior F-06 | Feedlot `not_ready` grade gate not applied on live-sale outlets | **Still open.** `manageLivestockDepth` `action === 'auction'` calls `livestockSaleGate` + `lotFoodSafetyBlock` only; `cull_livestock` calls `liveHeadSaleGateBlock` only. Only `process_livestock` and `send_to_processing` enforce `cullClassForHerd` `NOT_READY`. | `source-verified` |

No prior finding has been resolved in this cycle.

## Findings (severity-ranked)

### F-01 — `rehome_livestock` exits head without consuming the sale gate (Medium)

- **Exact file / symbol:** `src/farmbench/tools/registry/animal-care.ts` → `rehome_livestock`
  tool entry (`order: 94`, `invoke`), `removeHead`, `recordLivestockWriteOff`,
  `recordHerdMovementInState`.
- **Caller chain:** public `rehome_livestock` → `invoke` → `payCost` → `removeHead` →
  `recordLivestockWriteOff` → `recordHerdMovementInState(kind:'transfer')`.
  No call to `livestockSaleGate` / `liveHeadSaleGateBlock`.
- **Persisted before/after:** before — `herd.head` N, active `disease`/`quarantineUntilDay`,
  `treatments[]` with unelapsed withdrawal. After — head reduced by `headCount`, herd
  removed if 0 head, `movements[]` gains a `transfer` row; no gate refusal.
- **Ledger / NAV effect:** `professional_fees` debit of `feeCents` (default `500 * headCount`)
  and cash credit; `recordLivestockWriteOff` writes off `herdValueCents`. No sale proceeds;
  NAV drops by the write-off. A quarantined pen therefore leaves NAV at the book write-off
  instead of remaining a blocked liability.
- **Evidence class / severity:** `source-verified` / Medium (Gate 8 anti-laundering).
- **Exact fix:** in `rehome_livestock.invoke`, call `liveHeadSaleGateBlock(state, herd,
  rehomeScope.animalIds)` (or `livestockSaleGate`) before `payCost`/`removeHead` and return
  the block result on refusal, mirroring `cull_livestock`. Reuse the existing
  `QUARANTINE_BLOCK`, `WITHDRAWAL_BLOCKED`, `CLINICAL_SICK`, `DEADSTOCK_NOT_SALEABLE` codes
  rather than inventing a new one.
- **Negative regression (N5-style):** seed 1, `buy_livestock feedlot head=10`; `manage_livestock
  action=treat product=antibiotic` with label withdrawal; then `rehome_livestock headCount=1`
  → assert code `WITHDRAWAL_BLOCKED`, `herd.head` unchanged (10), ledger posting count
  unchanged, no new `transfer` movement.
- **Positive regression:** same state after the withdrawal ticks elapse (or with no disease /
  withdrawal) → `rehome_livestock headCount=1` succeeds, `herd.head` becomes 9, one
  `professional_fees` debit posted exactly once.

### F-02 — Late-sale feed-waste haircut is never armed for feedlot (Medium)

- **Exact file / symbol:** `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`
  (`lateSaleFeedWaste` assigned only inside the `herd.speciesId === 'broiler'` block, line
  824); consumers `src/farmbench/engine/livestock-processing.ts#applyLateSaleDiscountCents`,
  called from `src/farmbench/tools/registry/markets.ts` (`send_to_processing`) and
  `src/farmbench/tools/registry/animal-care.ts` (`process_livestock`).
- **Caller chain:** `send_to_processing` / `process_livestock` → `gate.lateSaleFeedWaste`
  → `applyLateSaleDiscountCents(payout, gate.lateSaleFeedWaste)`. For feedlot the flag is
  `undefined`, so `discountCents` is always 0.
- **Persisted before/after:** no state difference on a late feedlot load; `lateSaleFeedWaste`
  is absent from the returned `livestockSaleGate` result, so the late condition never becomes
  persisted truth.
- **Ledger / NAV effect:** payout has no 5% haircut; the receivable and
  `livestock_sales`/`livestock` settlement overstate proceeds by 5% on a late load.
- **Evidence class / severity:** `source-verified` / Medium.
- **Exact fix:** in `livestockSaleGate`, compute a feedlot late-sale flag from persisted
  state, e.g. `herd.speciesId === 'feedlot' && ((herd.avgWeightKg ?? 0) > 1.4 *
  marketWeightKg)` or `daysOnFeed > COHORT_DAYS_TO_MARKET.feedlot + window`, and include
  `lateSaleFeedWaste: late` in the returned gate result for feedlot. Keep the published
  `PROCESSOR_LATE_SALE_DISCOUNT_SHARE = 0.05` and the once-applied settlement order so both
  outlets stay in parity.
- **Negative regression:** seed 1, buy feedlot, grow/advance to `avgWeightKg` above the late
  threshold; call `send_to_processing` → assert `lateSaleFeedWaste === true` and
  `lateSaleDiscountCents > 0`; then on a fresh copy at the same state, `process_livestock`
  asserts the same discount and that it is not applied twice.
- **Positive regression:** a feedlot still inside the window delivers with
  `lateSaleFeedWaste === false` and `lateSaleDiscountCents === 0`.

### F-03 — Pen condition / ammonia / manure hygiene is opt-in only (Medium)

- **Exact file / symbol:** `src/farmbench/engine/livestock-husbandry.ts#penConditionBand`,
  `#penConditionGainFactor`, `#ammoniaPpmForHerd`; `src/farmbench/engine/predation.ts#advancePredationNight`
  (iterates only herds with an existing `predation` seam, `if (current0 === undefined) continue`);
  `src/farmbench/engine/livestock-tick.ts` (`manureKg` accrues but does not drive pen state).
- **Caller chain:** `advancePredationNight` is the only writer of `beddingConditionPct`
  decay; the seam is created by the opt-in `manage_predation` tool, not by `buy_livestock`.
- **Persisted before/after:** a bought feedlot has `predation === undefined`; therefore
  `penConditionBand` reads default 90 → `clean`, `ammoniaPpmForHerd` computes 0,
  `penConditionGainFactor` returns 1.0, while `manureKg` grows 20 kg/head/day.
- **Ledger / NAV effect:** none directly; economic loss from stale bedding/ammonia is never
  priced unless the herd is opted in.
- **Evidence class / severity:** `source-verified` / Medium.
- **Exact fix:** in `advanceHerdForTick` (or the Night manure step) derive pen condition from
  persisted `manureKg` for feedlot, e.g. compute a manure-load ratio
  `manureKg / (head * daily_manure_kg_per_head * daysSinceColdCleaning)` and map it onto the
  existing `PEN_CONDITION_GAIN_BANDS`; initialise `beddingConditionPct` on buy, or have
  `penConditionPct` fall back to a manure-derived value when the predation seam is absent.
  Do not create a new hidden counter; document the change in `lat.md/livestock-systems.md`.
- **Negative regression:** seed 1, buy 40-head feedlot, hold 30 days without
  `manage_predation` or `remove_manure` → assert `penConditionBand` is not `clean` and
  `ammoniaPpm > 0` (currently fails: band `clean`, ammonia 0).
- **Positive regression:** same pen after `remove_manure` → `manureKg` drops and
  `penConditionBand` recovers to `clean`; `penConditionGainFactor` returns to 1.0.

### F-04 — No cross-pen shared-bunk / water / equipment coupling for feedlot (Medium)

- **Exact file / symbol:** `src/farmbench/engine/livestock-cohorts.ts#advanceAnimalsSeir`
  (reads only `input.penPressure[cohortId]`), `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease`
  (own prevalence), `#neighbourIntroductionMultiplier` (seed-gated introduction uplift),
  `#herdSharesWaterWith` (requires matching `paddockId`).
- **Caller chain:** `advanceHerdForTick` → `advanceHerdDisease` with
  `sharedWater: herdSharesWaterWith(herd, state.livestock)`.
- **Persisted before/after:** one infected herd produces no direct exposure on a second
  feedlot herd; the second herd's infection probability only rises via the
  `introductionMultiplier` on its own infection draw (proximity 0.5 across premises).
- **Ledger / NAV effect:** none; no shared-resource cost/contact term.
- **Evidence class / severity:** `source-verified` / Medium (Gate 4).
- **Exact fix:** add a drive-alley/shared-bunk contact term for feedlot herds with the same
  `premisesId` or adjacent facility id, folded into `withinHerdContactFactor` /
  `introductionMultiplier`, bounded by the same `WITHIN_HERD_CONTACT_CAP = 2`. Do not leak
  via `advanceAnimalsSeir` cross-pen (keep the documented pen isolation).
- **Negative regression:** seed 1, two feedlot herds on the same premises, infect herd A,
  assert herd B incidence/prevalence rises above the baseline draw without a shared
  `paddockId`.
- **Positive regression:** a single isolated feedlot herd has unchanged baseline incidence
  (no self-amplification).

### F-05 — `process_livestock` defaults an unweighed feedlot to 500 kg (Low)

- **Exact file / symbol:** `src/farmbench/tools/registry/animal-care.ts` (`process_livestock`)
  `avgWeightKg = cohortMeanWeightKg ?? herd.avgWeightKg ??
  DEFAULT_CULL_WEIGHT_KG[herd.speciesId] ?? 0`;
  `src/farmbench/engine/livestock-breeding.ts#DEFAULT_CULL_WEIGHT_KG.feedlot = 500`.
- **Caller chain:** `process_livestock` → `beefCarcassGradeForHerd` and
  `livestockProductLotAmounts` both use the defaulted weight.
- **Persisted before/after:** a herd with no `avgWeightKg` gets a 500 kg basis (share 0.77
  → `select`), and a minted `graded-carcass` lot priced off it. A bought feedlot always has
  `avgWeightKg = 380` set, so this is reachable before measurement only for imported/legacy
  state and still requires `weight > 0`.
- **Ledger / NAV effect:** a lot could be over-valued relative to a genuinely unweighed
  herd's true weight.
- **Evidence class / severity:** `source-verified` / Low.
- **Exact fix:** mirror `send_to_processing`'s `VALIDATION_ERROR` "carcass weight is unknown"
  gate in `process_livestock` for `feedlot` (and other meat species) when `herd.avgWeightKg`
  is undefined, or persist a scale/weigh session result first.
- **Negative regression:** build a feedlot herd state with `avgWeightKg` deleted and call
  `process_livestock` → assert `VALIDATION_ERROR` (or that the lot is not minted with a
  fabricated weight).
- **Positive regression:** a weighed feedlot herd processes normally and the lot grade
  matches `beefCarcassGradeForHerd`.

### F-06 — Feedlot `not_ready` grade gate is not applied on live-sale outlets (Low)

- **Exact file / symbol:** `src/farmbench/engine/livestock-cohorts.ts#cullClassForHerd`
  (feedlot ready at 0.7–1.4 × 650 kg and not sick); enforced only in
  `src/farmbench/tools/registry/animal-care.ts#process_livestock` and
  `src/farmbench/tools/registry/markets.ts#send_to_processing`; not in
  `manageLivestockDepth` `action === 'auction'` or `cull_livestock`.
- **Caller chain:** `manage_livestock action=auction` → `livestockSaleGate` only (no
  `cullClassForHerd` check); `cull_livestock` → `liveHeadSaleGateBlock` only.
- **Persisted before/after:** an immature/sick feedlot can be sold live or auctioned once
  quarantine/withdrawal are clear, whereas the same animal cannot be processed.
- **Ledger / NAV effect:** the live sale settles at the cull price curve instead of the
  `NOT_READY` refusal; the pen is removed.
- **Evidence class / severity:** `source-verified` / Low.
- **Exact fix:** either apply `cullClassForHerd` `not_ready` to `auction` and
  `cull_livestock` for feedlot (so all four outlets agree), or document the policy that a
  live market sale is intentional before market weight and restrict only processing.
- **Negative regression:** buy a 380 kg feedlot and call `auction` → assert current
  behaviour (allowed) is either explicitly documented or refused with `NOT_READY` after the
  fix.
- **Positive regression:** at ≥ 0.7 × 650 kg the same outlet still succeeds and prices from
  `beefCarcassGradeForHerd`.

### F-07 — `withProcessorSlotBooking` is additive, not a coded refusal (Low)

- **Exact file / symbol:** `src/farmbench/engine/livestock-processing.ts#withProcessorSlotBooking`
  (`booked + safeHead` returned as a new map, no guard); `processorSlotLedgerKey`,
  `processorBookedHead`, `processorDeliveryAcceptance` (`reasons.push('processor capacity
  booked')`), `processorCapacityGate` (`PROCESSOR_CAPACITY_OVERFLOW`).
- **Caller chain:** `send_to_processing` →
  `processorDeliveryAcceptance({ requestedHead, bookedHead, dailyCapacityHead })` →
  refusal `DELIVERY_REJECTED`; only on acceptance does it call
  `withProcessorSlotBooking(...)` and persist the ledger.
- **Persisted before/after:** a delivery that would exceed capacity returns
  `DELIVERY_REJECTED` and does not call `withProcessorSlotBooking`; a direct call to
  `withProcessorSlotBooking` on an already-full key silently sums the head with no code.
- **Ledger / NAV effect:** none while the acceptance gate runs; a direct engine caller could
  overwrite a full slot.
- **Evidence class / severity:** `source-verified` / Low (prompt N8 naming requirement).
- **Exact fix:** change `withProcessorSlotBooking` to return a discriminated result
  `{ ok: true, ledger } | { ok: false, code: 'PROCESSOR_SLOT_FULL' }` (or throw), reading
  `processorBookedHead` against the cap and refusing when `booked + head > dailyCapacityHead`;
  make `send_to_processing` map the refusal onto its existing `DELIVERY_REJECTED` path so
  the public shape does not change.
- **Negative regression:** fill `processorSlotLedger` to `dailyCapacityHead` for a key and
  call `withProcessorSlotBooking` → assert a coded refusal and an unchanged ledger map.
- **Positive regression:** a key with headroom returns `ok: true` and the incremented map
  exactly once.

## Notes

- `beef_feedlot` is not a buy alias; `SPECIES_ID_ALIASES` maps `feeder`, `feeder_cattle`
  and `feedlot_cattle` to `feedlot`. Recorded in README; no code change requested because
  the prompt itself states the catalog and buy tool use `feedlot`.
- `withProcessorSlotBooking` is additive, not a refusing function; the double-booking
  refusal lives in `processorDeliveryAcceptance` (see F-07 and gate 8) — the prompt's
  naming of `withProcessorSlotBooking` as the refusal site is not satisfied literally.
