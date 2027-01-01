# Findings and fixes

Re-derived from current source on 2026-12-29 for
`prompts/scenario-prompts/93-minimum-input-flower-farmer.md`.

Method: static source verification only. **Evidence class `source-verified`** for every finding.
No runtime probe, no `bun test`, no live model provider.

Audit header: seed `--seed 1` (recorded, not re-probed) · ruleset `realism_v1` · opening
`createOpeningState` (F-001 40 ac, cash 10,000,000c, opening fleet, barn/machine shed/grain bin,
herd H-001) · active domains `farm, livestock, machinery, storage` · horizon 365 days / 1,460 ticks.

Each finding carries an exact file/symbol fix and a proposed positive and negative regression
scenario for the source test suite. The scenarios are proposals, not implemented tests.

---

## MF-01 — Critical — No cooler-free harvest/holding path

**Finding.** Every repeat-cut flower settlement is gated on a serviceable flower cooler. With no
cooler, a cut never mints a lot: the harvest order is returned to `queued` with
`pausedReason: COOLING_REQUIRED`, no cut counter advances, and `hold_flowers` and `sell_direct`
refuse. The persona's "lean or absent cooler" path is therefore logically impossible.

**Source.**
- `src/farmbench/engine/infrastructure-assets.ts#flowerCoolingGate` (L464) — returns
  `{ ok: false, code: COOLING_REQUIRED, data: { enablingTool: 'build_structure' } }` when no
  cooler exists.
- `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion` (L1464) — queues the order
  and returns without minting a lot.
- `src/farmbench/engine/crop-zone-commit.ts` (L1425) — the same gate on zoned cuts.
- `src/farmbench/tools/registry/storage.ts#holdFlowers` (L1905) — refuses `COOLING_REQUIRED`.
- `src/farmbench/tools/registry/market-channels.ts#sell_direct` (L839) via
  `src/farmbench/engine/infrastructure-assets.ts#flowerLotCoolingGate` (L517) — requires the lot be
  persisted inside a serviceable cooler.
- `src/farmbench/engine/flower-quality.ts#NO_COOLER_TEMPERATURE_C` (L144) and
  `#NO_COOLER_RH_PCT` (L145) exist, but `src/farmbench/engine/crop-quality.ts` (L1360-1400) only
  selects `holdingMode: 'no_cooler'` when a linked cooler is unhealthy — unreachable with no cooler.

**Fix.** Add an explicit ambient/no-cooler branch instead of a hard gate:
1. `infrastructure-assets.ts#flowerCoolingGate` — return a third shape
   `{ ok: true, mode: 'no_cooler', holdingTempC: NO_COOLER_TEMPERATURE_C, holdingRhPct: NO_COOLER_RH_PCT }`
   (or add `#flowerHoldingTier(state)` with `cooler | no_cooler`).
2. `crop-completion.ts#applyFlowerHarvestCompletion` and `crop-zone-commit.ts` — on `no_cooler`,
   mint the lot stamped `storageQuality.holdingMode = 'no_cooler'` rather than queuing.
3. `storage.ts#holdFlowers` — accept `no_cooler` and stamp `holdingMode: 'no_cooler'`.
4. `market-channels.ts#sell_direct` and `markets-specialty.ts#settle_specialty_contract` — accept a
   `no_cooler`-stamped lot at a no-cooler decay/price path.

**Proposed regression — positive.** Harvest 1 ac `cut_flowers` with no cooler: expect `OK`, one lot
minted with `storageQuality.holdingMode === 'no_cooler'`, `cutsThisYear` incremented, and the
`flowerEnterpriseBudget` cost stack recording no cooler capital.
**Proposed regression — negative.** Hold that lot without a cooler: expect the ambient decay rate
(`decayPerDay` = 4.75/day at 24 C / 55% RH) rather than the cooler rate, and expect
`sell_direct` to refuse a lot whose cooler was decommissioned (not silently serve it).

---

## MF-02 — High — Cooler setpoints stamped on an un-held whole-field lot (free cold chain)

**Finding.** `applyFlowerHarvestCompletion` stamps the farm cooler's `holdingTempC`/`holdingRhPct`
into `storageQuality` without setting `storageStructureId`. The decay reader treats any lot with a
numeric `holdingTempC` as `cooler` mode, so a bunch left in the yard decays at ≈1.0/day instead of
the ambient 4.75/day. The observation also reports a 3.5 C holding temperature for a lot that is not
in any cooler.

**Source.**
- `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion` — `heldStorageQuality`
  block (L1540-1560).
- `src/farmbench/engine/crop-quality.ts` — `linkedCooler` / `holdingMode` derivation (L1355-1390).
- `src/farmbench/engine/flower-quality.ts#flowerDecayParameters` (L155-176) —
  `linkedCooler` inferred from `holdingTemperatureC`/`holdingRhPct`.

**Fix.** Do not stamp cooler setpoints at harvest; stamp them only in `holdFlowers` after the lot is
linked (`storageStructureId === cooler.id`). Alternatively, make `crop-quality.ts` and the
observation slice require `flowerLotCoolingGate(state, lot).ok` before passing cooler temperatures.

**Proposed regression — positive.** Harvest a whole-field flower lot, never call `hold_flowers`:
expect `storageQuality.holdingTempC` to be `undefined` and `flowerDecayProfile` to use
`mode: 'no_cooler'`.
**Proposed regression — negative.** Call `hold_flowers`: expect `storageStructureId` and setpoints to
appear together, and the decay profile to switch to `cooler`.

---

## MF-03 — High — No hand-weeding path

**Finding.** The persona's "hand weeding" lever does not exist. `weededRecently` only counts a
completed work order with `operation === 'weed'`, and creating/activating such an order resolves a
machine hoe/weeder implement. Withholding chemical spray leaves no cheap alternative — weed pressure
simply grows with `daysPlanted` and lowers `fieldPestQuality`.

**Source.**
- `src/farmbench/engine/agronomy.ts#weededRecently` (L455) — counts only `operation === 'weed'`.
- `src/farmbench/tools/registry-work-orders.ts` — `resolveOperationSeams` (L747) resolves
  `tool`/`implementId` against owned machines (hoe/weeder).
- `src/farmbench/engine/scheduler/machine-capability.ts` (L1082, L1126) —
  `boundEquip.capabilities.includes(order.operation)`.
- `src/farmbench/engine/scheduler/capacity.ts` — no `HAND_WEED` rate exists (only
  `HAND_HARVEST_LABOUR`).

**Fix.** Add an owner/crew hand-weed path: extend `createWorkOrder` for `operation: 'weed'` with a
`tool: 'hand'` value that skips the machine-capability gate and books `handWeedHoursForAcres` (new
table in `scheduler/capacity.ts`) through the same `recordOperatorHoursWorked` seam; make
`weededRecently` accept it unchanged.

**Proposed regression — positive.** With no hoe/weeder owned, create and complete a
`create_work_order operation=weed tool=hand` on 1 ac: expect `OK`, `weededRecently` true and
`fieldPestQuality` reset.
**Proposed regression — negative.** Request `tool=hand` on a machine-only weeding tool / while
operator fatigue ≥ 90: expect the same refusal codes as other hand operations
(`OPERATOR_EXHAUSTED`) and no seedbank reset.

---

## MF-12 — High — `flower_grading` bench is loss-making at published rates

**Finding.** The flower grading bench charges 12 labour-minutes per kg at 30c/min
(`POSTHARVEST_LABOUR_CENTS_PER_MINUTE`) and grants only a 15% value premium. One cut-flower bunch
weighs 0.3629 kg (0.8 lb), so grading costs **130.6c/bunch** in labour plus 0.73c energy, while the
15% premium on a 650c base bunch is only **97.5c**. The documented "lean grading" step therefore
loses money at the published catalogue rates unless the lot's base value exceeds ≈ 871c/bunch, and it
cannot lift a flower grade at all.

**Source.**
- `src/farmbench/engine/postharvest.ts#POSTHARVEST_LINES` (L53-63): `flower_grading` —
  `labourMinutesPerKg: 12`, `energyCentsPerKg: 2`, `valuePremiumPct: 15`.
- `src/farmbench/engine/postharvest.ts` (L208): `POSTHARVEST_LABOUR_CENTS_PER_MINUTE = 30`.
- `src/farmbench/engine/postharvest.ts#processHarvestLot` (labour/energy/premium block).
- `src/farmbench/engine/flower-contract.ts#FLOWER_NET_WEIGHT_LB_PER_BUNCH` (0.8 lb).

**Fix.** Recalibrate `flower_grading` — either the labour rate (`labourMinutesPerKg` ≈ 4–5 for a
bench-graded bunch), the premium (`valuePremiumPct` above the labour cost), or both — and publish the
per-bunch margin in `get_postharvest_status` so the agent can see whether a grading pass pays.

**Proposed regression — positive.** Grading one 650c bunch costs less than the 97.5c premium it
grants (net positive) and the graded lot sells for more than the raw lot.
**Proposed regression — negative.** A grade that the bench cannot improve must not add a premium that
is not backed by value; a caller `grade` argument must still be ignored.

---

## MF-04 — Medium — Hand cut requires a pre-paid custom harvest crew (and still binds a machine)

**Finding.** A `harvest_field` order for `cut_flowers` is queued with `HAND_HARVEST_CREW_REQUIRED`
unless a custom crew (crew 4, ≥ the field acres, covering the day) is booked first. `bookCustomCrew`
charges cash at booking (48,000c/ac). There is no owner-labour hand-cut booking, and the order still
auto-binds a machine with the `harvest` capability (the opening `combine_class7` is unrestricted and
will cut flowers).

**Source.**
- `src/farmbench/tools/registry-work-order-harvest.ts#createHarvestWorkOrder` (L455-490) —
  `handHarvestCrewCovers` gate.
- `src/farmbench/engine/scheduler/capacity.ts#HAND_HARVEST_LABOUR` (L190) — `cut_flowers`
  crewSize 4, 12 h/ac, 48,000c/ac.
- `src/farmbench/tools/harvest-gates.ts#handHarvestCrewCovers` (L234).
- `src/farmbench/engine/harvest-logistics.ts#bookCustomCrew` (L119) — cash `contractor_expense`.

**Fix.** Add an owner-only crew fallback for `cut_flowers`/`sunflower_flowers`
(`handHarvestCrewCovers` → owner hours × `FLOWER_CUT_HOURS_PER_ACRE` when no custom crew is booked),
and require the flower cutting implement (or make `machineId` optional) for flower-only harvests.

**Proposed regression — positive.** Book no custom crew, set the owner as operator: expect the
harvest to proceed on owner hours with no `contestant_expense` debit.
**Proposed regression — negative.** Offer a mass harvest with an unqualified operator / a machine
whose `crop_scope` excludes flowers while a scoped flower header is required: expect
`IMPLEMENT_INCOMPATIBLE` and no lot.

---

## MF-05 — Medium — Zoned flower cuts stamp no holding setpoints (parity gap)

**Finding.** `harvestZone` builds `flowerStorageQuality` without `holdingTempC`/`holdingRhPct`;
the whole-field path stamps them (albeit wrongly per MF-02). The same unheld lot therefore decays at
different rates depending on whether it was cut whole-field or per zone.

**Source.**
- `src/farmbench/engine/crop-zones.ts#harvestZone` (L1310; flower storage-quality block
  L1425-1440).
- Compare `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion` (L1540-1560).

**Fix.** Centralise the harvest-time storage-quality stamp in one helper shared by both paths so
either both stamp cooler setpoints after a successful `hold_flowers` link or neither does at harvest.

**Proposed regression — positive.** Cut the same crop whole-field and per zone: expect the two lots
to produce the same `flowerDecayProfile` given identical holding state.
**Proposed regression — negative.** Change only the zone lot's `storageStructureId`: expect its decay
mode to change accordingly, not to stay stuck at cooler values.

---

## MF-06 — Medium — No no-line grading path

**Finding.** `process_harvest_lot` requires an owned post-harvest line; `processHarvestLot` returns
`UNKNOWN_ID` when the line does not exist. The cheapest flower option is a 350,000c
`flower_grading` bench. There is no hand-grading or no-line alternative, and the bench cannot lift a
flower grade (it preserves the persisted grade and applies only a 15% value premium).

**Source.**
- `src/farmbench/engine/postharvest.ts#processHarvestLot` (L508) —
  `(state.extendedSystems?.postharvest?.lines ?? []).find(...)`; `UNKNOWN_ID` when absent.
- `src/farmbench/engine/postharvest.ts#POSTHARVEST_LINES.flower_grading` (L53-63).
- `src/farmbench/engine/postharvest.ts#processHarvestLot` — flower branch preserves `lot.grade`.

**Fix.** Either (a) add a zero-capital hand-grade action (owner hours, no premium, no shelf-life
reset) to the same `process_harvest_lot` handler, or (b) document the bench as a mandatory capital
step and surface the cost in `get_profit_levers`.

**Proposed regression — positive.** With no line, call `process_harvest_lot` on a flower lot with
`bench: 'hand'`: expect an accepted lower-grade lot with `gradedShelfLifeDays` set, no energy debit.
**Proposed regression — negative.** Call `process_harvest_lot` with an unknown `lineId`: still
`UNKNOWN_ID` (no silent creation of a free line).

---

## MF-07 — Medium — `settle_specialty_contract` uses the farm-level cooler gate

**Finding.** Every other flower sale path uses `flowerLotCoolingGate(state, lot)` (the lot must be
inside a serviceable cooler). `settle_specialty_contract` only calls `flowerCoolingGate(state)`,
which is satisfied by any serviceable cooler existing, so an unheld flower lot can settle there.

**Source.**
- `src/farmbench/tools/registry/markets-specialty.ts` (L1026) — `flowerCoolingGate(state)`.
- `src/farmbench/tools/registry/market-channels.ts` (L839) — `flowerLotCoolingGate(state, lot)`.
- `src/farmbench/tools/registry/storage.ts#holdFlowers` (L1905) — farm-level + writes the link.

**Fix.** Replace the farm-level call in `markets-specialty.ts` with
`flowerLotCoolingGate(state, lot)` so the outlet matches the direct channel and the decay authority.

**Proposed regression — positive.** Settle a lot linked to a serviceable cooler: expect `OK`.
**Proposed regression — negative.** Settle an unheld flower lot through
`settle_specialty_contract`: expect `COOLING_REQUIRED` (same as `sell_direct`).

---

## MF-08 — Medium — Two clocks on a graded flower lot; fixed 7-day shelf life ignores cooler/vase life

**Finding.** `process_harvest_lot` stamps `gradedShelfLifeDays = 7`
(`POSTHARVEST_GRADED_SHELF_LIFE_DAYS`) on every graded lot, independent of holding temperature or
the flower's vase life. `advancePostharvestNight` expires the lot at that fixed 7 days and writes
down 60%. Separately, `advanceFlowerQuality` still runs on the graded id (the skip only exempts
`processed_*` product ids), so the same lot has two independent expiry clocks.

**Source.**
- `src/farmbench/engine/postharvest.ts` (L200) — `POSTHARVEST_GRADED_SHELF_LIFE_DAYS = 7`.
- `src/farmbench/engine/postharvest.ts#advancePostharvestNight` (L759).
- `src/farmbench/engine/crop-quality.ts` — flower decay branch skips only `processed_*` (L1337-1350).

**Fix.** Make the graded shelf life for flowers derive from the persisted flower vase life
(`remainingVaseLifeDays`) and the holding tier (`cooler` vs `no_cooler`), and skip flower vase decay
for a lot that has been graded if the shelf-life clock already owns expiry (or use one clock).

**Proposed regression — positive.** Grade a `florist_a` lot with 7 vase days in a cooler: expect
shelf life ≥ the vase-life curve, not a hard 7 days.
**Proposed regression — negative.** Grade a `no_cooler` lot: expect it to expire faster than the
cooler lot of the same grade, and only one write-down posting per lot.

---

## MF-09 — Low — `holdFlowers` never persists `holdingMode`

**Finding.** `FlowerNightInput.holdingMode` exists, but no writer sets `storageQuality.holdingMode`;
the decay path and the observation slice infer the mode from the linked structure. The persisted
lot therefore has no record of whether it was deliberately held in ambient air.

**Source.** `src/farmbench/tools/registry/storage.ts#holdFlowers` (L1871) writes
`holdingTempC`/`holdingRhPct` and `storageStructureId`, not `holdingMode`;
`src/farmbench/engine/flower-quality.ts#flowerDecayParameters` (L162) infers it.

**Fix.** Write `holdingMode` in `holdFlowers` (and in the harvest stamp from MF-01/MF-02) so the
persisted truth matches what the decay reader and the observation display.

**Proposed regression — positive.** After `hold_flowers`, `lot.storageQuality.holdingMode ===
'cooler'`; after the MF-01 ambient branch, `'no_cooler'`.
**Proposed regression — negative.** A lot with no `holdingMode` must not silently default to cooler
unless a linked serviceable structure proves it.

---

## MF-10 — Low — `supplierOrderFill` has no production caller

**Finding.** `supplierOrderFill` is imported only by `tests/unit/engine/input-macro-stockout.test.ts`.
`placeInputOrder` re-implements the same fill arithmetic inline, so the helper is dead code and the
two can drift.

**Source.** `src/farmbench/engine/input-market.ts#supplierOrderFill` (L144);
`#placeInputOrder` (L595, inline fill at L692-745).

**Fix.** Route `placeInputOrder` through `supplierOrderFill` (or delete the helper) so one authority
prices a short fill.

**Proposed regression — positive.** A stock-out order returns `PARTIAL_FILL` with the same fillable
quantity from both the helper and the dispatcher.
**Proposed regression — negative.** Zero-availability returns `STOCK_OUT` with no inventory and no
cash move.

---

## MF-11 — Low — `get_storage_status` flower rows omit structure id, cooler gate and graded shelf life

**Finding.** The flower rows in `get_storage_status` report grade/vase life/temp but not
`storageStructureId`, not the cooler gate state, and not the 7-day graded shelf life. When a lot has
`storageQuality`, its `enablingTool` is `'get_storage_status'` (the same tool) — a dead-end hint.

**Source.** `src/farmbench/tools/registry/observability.ts#get_storage_status` (L342-375).

**Fix.** Add `storageStructureId`, a cooler gate result, and (for `-GRADED` ids)
`gradedShelfLifeDays` / remaining days; set enablingTool to `sell_direct` or
`manage_storage action=hold_flowers` as appropriate.

**Proposed regression — positive.** A held cooler lot reports `structureId` and `coolerGate.ok:
true`; an unheld lot reports `coolerGate.ok: false` and `enablingTool: build_structure`.
**Proposed regression — negative.** A lot with unknown storage state must not report a fabricated
cooler.

---

## Resolved in current source (do not re-report)

| Prior id | Status | Evidence |
|---|---|---|
| prior MI-04 (per-cut labour ledger line) | **Resolved** | `crop-completion.ts#applyFlowerHarvestCompletion` posts `labor`/`cash`; `labor.ts#postFlowerCutLabour` accrues the worker |
| prior MI-06 (`flower_cull` admits cull) | **Resolved** | `markets.json` `flower_cull.accepted_grades = ["cull"]`; `direct-channels.ts#channelAcceptsGrade` |
| AUD-03 (standing before pricing) | **Resolved** | `market-channels.ts#sell_direct` calls `buyerStandingBlock` before price derivation |
| HI-04 (transplant crops) | **Resolved** | `transplants.ts#TRANSPLANT_CROPS` includes `cut_flowers`, `sunflower_flowers` |
| AUD-02 (flower heat branch) | **Resolved** | `crop-zones.ts#floweringHeatGroup` → `FLOWERING_HEAT_RULES.cut_flowers/sunflower_flowers` |
| High (zoned harvest bypass) | **Resolved** | `crop-zone-commit.ts` (L1425) calls `flowerCoolingGate` and queues |

## Severity summary

| Severity | Count | Ids |
|---|---|---|
| Critical | 1 | MF-01 |
| High | 3 | MF-02, MF-03, MF-12 |
| Medium | 5 | MF-04, MF-05, MF-06, MF-07, MF-08 |
| Low | 3 | MF-09, MF-10, MF-11 |

---

## Implementation status (post-remediation)

All twelve findings were re-checked against the current tree and implemented or
re-verified. The original audit above is preserved verbatim as the
pre-remediation snapshot.

| Finding | Severity | Status | Files / symbols changed | Test / probe evidence | Intentional behavior change |
|---|---|---|---|---|---|
| MF-01 | Critical | **Implemented and verified** | `src/farmbench/engine/infrastructure-assets.ts#flowerHoldingTier`, `#flowerHarvestStorageQuality`, `#flowerLotCoolingGate`; `crop-completion.ts#applyFlowerHarvestCompletion`; `crop-zone-commit.ts`; `tools/registry/storage.ts#holdFlowers`; `market-channels.ts`; `markets-specialty.ts` | `tests/unit/v6-minimum-input-flower-farmer.test.ts` (no-cooler harvest, ambient hold, sell_direct, specialty lot gate); `tests/flower-cooler.test.ts` | No-cooler harvest/hold/sale is now a supported ambient tier instead of `COOLING_REQUIRED`; an unheld cooler-era lot remains refused. |
| MF-02 | High | **Implemented and verified** | `crop-quality.ts#harvestQualityOverlay`; `crop-completion.ts#heldStorageQuality`; `crop-zone-commit.ts`; `tools/registry/storage.ts#holdFlowers` | `v6-minimum-input-flower-farmer.test.ts` (no harvest setpoints, cooler hold setpoints); `tests/unit/agent-readiness-v6-flower-zone-specialist.test.ts` | Harvest no longer stamps farm cooler setpoints; `hold_flowers` writes them only after linking a serviceable structure. |
| MF-03 | High | **Implemented and verified** | `scheduler/capacity.ts#HAND_WEED_HOURS_PER_ACRE`, `#handWeedHoursForAcres`; `scheduler/work-orders.ts#isHandOnlyWorkOrder`; `tools/registry-work-orders.ts#resolveOperationSeams`; `registry-work-order-activation.ts`; `scheduler/index.ts`; `agronomy.ts#weedCompletionCharges` | `v6-minimum-input-flower-farmer.test.ts` (hand weed completes and reduces seedbank; exhausted owner refused); `tests/unit/backlog-agent1-land-production.test.ts` | `start_work_order operation=weed tool=hand` is accepted as a machine-free owner-labour order with no per-acre implement/chemical charge. |
| MF-12 | High | **Implemented and verified** | `postharvest.ts#POSTHARVEST_LINES.flower_grading`, `#flowerGradingMarginPerBunch`; `tools/registry/crop-animal-expansion.ts#get_postharvest_status` | `v6-minimum-input-flower-farmer.test.ts` (positive per-bunch margin; `get_postharvest_status` margin) | Bench labour reduced to 4 min/kg and energy to 1c/kg, making the 15% premium net positive at 650c/bunch; margin is published. |
| MF-04 | Medium | **Implemented and verified** | `harvest-logistics.ts#handHarvestCrewCovered`; `harvest-gate-rules.ts#handHarvestCrewCovers`; `tools/registry-work-order-harvest.ts#withHarvestOperator`; `labor.ts#postFlowerCutLabour`; `crop-completion.ts`; `crop-zone-commit.ts`; manual activation in `scheduler/work-orders.ts`, `registry-work-order-activation.ts`, `scheduler/index.ts` | `v6-minimum-input-flower-farmer.test.ts` (owner harvest activates with no crew/machine; scheduler completion mints a lot); `tests/unit/agent-readiness-v6-flower-seasonal-labor.test.ts` | Owner-operator flower cuts bind the owner directly, charge owner hours, and do not require a paid custom crew or a machine. |
| MF-05 | Medium | **Implemented and verified** | `infrastructure-assets.ts#flowerHarvestStorageQuality`; `crop-zones.ts#ZoneHarvestInput.holdingMode`; `crop-completion.ts`; `crop-zone-commit.ts` | `v6-minimum-input-flower-farmer.test.ts` (whole-field and zoned ambient lots have the same mode/no setpoints); `backlog-agent1-land-production.test.ts` | Zoned and whole-field flower lots now share the same harvest-time storage-quality contract. |
| MF-06 | Medium | **Implemented and verified** | `postharvest.ts#processHarvestLot` (`bench: hand` / no-line path); `tools/registry/crop-animal-expansion.ts`; `tools/input-schema-fallbacks.ts#PROCESS_HARVEST_HANDLER_ARG_KEYS` | `v6-minimum-input-flower-farmer.test.ts` (hand grading succeeds with zero energy/premium; unknown line still `UNKNOWN_ID`) | A zero-capital hand-grade path exists, records owner hours, and preserves the persisted grade without a premium. |
| MF-07 | Medium | **Implemented and verified** | `tools/registry/markets-specialty.ts` uses `flowerLotCoolingGate(state, lot)` | `v6-minimum-input-flower-farmer.test.ts` (unheld lot refused through specialty settlement) | Specialty settlement now enforces the same lot-level holding gate as direct sale. |
| MF-08 | Medium | **Implemented and verified** | `postharvest.ts#gradedFlowerShelfLifeDays`; `crop-quality.ts#advanceStoredCropQuality` skips graded flower vase decay | `v6-minimum-input-flower-farmer.test.ts` (cooler shelf life >= 7, ambient shorter, graded list stable under vase decay) | Flower graded shelf life derives from remaining vase life and holding tier; graded flower lots have one expiry clock. |
| MF-09 | Low | **Implemented and verified** | `state/storage-state.ts#InventoryStorageQualityState.holdingMode`; `storage.ts#holdFlowers`; `crop-completion.ts`; `crop-zone-commit.ts`; `crop-quality.ts`; `observe-views-slices.ts` | `v6-minimum-input-flower-farmer.test.ts` (ambient and cooler modes persisted); `flower-cooler.test.ts` | Both cooler and ambient holding persist an explicit `holdingMode` instead of inferring everything at read time. |
| MF-10 | Low | **Re-verified / already resolved** | No code change needed. `input-market.ts#placeInputOrder` calls `supplierOrderFill`; `#inputAvailability` also uses it. | `tests/unit/engine/input-macro-stockout.test.ts` (11 pass, including supplierOrderFill OK/partial/out and stock caps) | None (already one fill authority in the current tree). |
| MF-11 | Low | **Implemented and verified** | `tools/registry/observability.ts#get_storage_status` flower rows | `v6-minimum-input-flower-farmer.test.ts` (structureId, coolerGate, enablingTool, graded shelf-life fields) | Storage readout exposes structure id, persisted holding mode, cooler gate, graded shelf life and a non-self enabling tool. |

### Verification summary

- Contestant-facing tests: `bun test tests/unit/v6-minimum-input-flower-farmer.test.ts` — 16 pass.
- Stale-contract tests updated to the new ambient/owner-hand contracts: `tests/flower-cooler.test.ts` (11 pass), `tests/unit/backlog-agent1-land-production.test.ts` (11 pass), `tests/unit/agent-readiness-v6-flower-zone-specialist.test.ts` (17 pass).
- Neighbouring flower regressions: `tests/unit/agent-readiness-v6-high-input-flower-farmer.test.ts` (22 pass), `tests/unit/agent-readiness-v6-flower-seasonal-labor.test.ts` (15 pass), `tests/unit/engine/input-macro-stockout.test.ts` (11 pass).
- `bunx biome check` on all touched files exits 0 with warning-only diagnostics.
- `bunx lat check` was run after updating `lat.md/flowers.md` and `lat.md/crop-operations.md`; it reports the repository's existing broken-link backlog (283 errors, none pointing at the new flower symbols).
