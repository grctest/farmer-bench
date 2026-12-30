# 04 — Baling gate

**Question:** does the bale action refuse wet hay, respect storage capacity,
mint provenance and an ordinary `hay` lot, and cap combustion loss?

**Verdict: works, with a narrow wet-bale path and a reachability caveat.**
The severe-moisture refusal, storage capacity intake, provenance lot, ordinary
`hay` inventory row and 20 %/night combustion cap all fire in the live engine.
The combustion-risk branch is only reachable by a salvage bale (18-22 %
moisture with rain/quality damage), because the normal ready gate is ≤18 %
and the hard refusal is ≥22 %.

## What the code does

`src/farmbench/engine/forage.ts#baleForage` (line 1054) and
`#applyForageWorkOrderCompletion` (line 1363):

- **Wet refusal:** `if (windrow.moisturePct >= WET_BALING_SEVERE_MOISTURE_PCT)`
  returns `WET_BALING_COMBUSTION_RISK` before any lot or cash movement
  (line 1065). The constant is 22 % from the alfalfa handling profile.
- **Readiness:** `status !== 'ready'` is refused with `PREREQUISITE` unless
  `salvage` is true (`status !== 'ready' && (rainHits >= 2 || qualityPct <= 60)`,
  line 1068).
- **Storage capacity:** `storageCapacityAvailable(occupiedKgFor(storageId),
  FORAGE_STORAGE_CAPACITY_KG[storageId]) < quantityKg` refuses with
  `STORAGE_FULL`; the refusal names `nextStorage` and returns an enabling tool
  while leaving the windrow intact (lines 1113-1140).
- **Provenance + ordinary hay lot:** the lot record is minted with
  `canonicalForageLotId(inventoryLotId)` and the inventory row uses
  `productId: 'hay'`, `unit: 'kg'`, `valueCents: quantityKg * valueCentsPerKg`,
  plus `storageQuality` (moisture, storage id, `nightlySpoilageOwned: true`,
  `storability`, `storageLossPct`) — lines 1160-1260.
- **Combustion risk:** `combustionRiskPct = round(((moisture − safeMax) /
  (WET_BALING_SEVERE_MOISTURE_PCT − safeMax)) × 100)` when above the safe band;
  `advanceForageNight` caps a single-night loss at
  `FORAGE_COMBUSTION_MAX_LOSS_SHARE = 0.2` (line 145).
- **Price provenance:** bale value comes from state-derived quality, moisture
  band, salvage, early-cut/delay pricing (`foragePriceFactor`) and the 18¢/kg
  base — no caller price is read.

## What the runtime probes showed

Engine probe (`probes/forage_engine_result.json`):

- **Storage capacity:** field stack occupied 20,000/25,000 kg; a 40-acre bale
  attempt into `field` returned a `FORAGE_BALE_BLOCKED` notice with
  `blockedCode: "STORAGE_FULL"`, `resumable: true`, message
  `"try storage barn"`; inventory was unchanged and the windrow stayed `ready`.
- **Wet refusal:** a ready windrow forced to 22 % returned
  `FORAGE_BALE_BLOCKED` / `WET_BALING_COMBUSTION_RISK` and minted no lot.
- **Salvage bale:** 21 % moisture, 2 rain hits, quality 50 → lot
  `FORAGE-L-FORAGE-0-1-0` with `quantityKg 7,223`, `combustionRiskPct 75`,
  `valueCentsPerKg 6`, and an ordinary `hay` inventory row.
- **Combustion cap:** the next Night burned **1,445 kg of 7,223 (20.0 %)** —
  1,444 kg from the capped combustion share plus 1 kg spoilage — and emitted
  `FORAGE_COMBUSTION`. `forageAlerts` contained a `forage:combustion:` alert.
- **Pre-cut gate:** the dispatcher probe bale order while the windrow was
  `curing` was allowed at schedule time (`OK`, `WO-002`, proposed) and had to
  be cancelled; the wet/ready gate only fires at settlement.

Dispatcher probe (`probes/forage_loop_result.json`):

- Bale after cure: `WO-003`, complete on day 172, lot
  `FORAGE-L-FORAGE-0-171-0` (10,537 kg, 12 % moisture, quality 50,
  combustion risk 0, 7¢/kg → book value 73,759¢), matching ordinary inventory
  lot `L-FORAGE-0-171-0` with `productId: "hay"` and `unit: "kg"`.
- Caller `moisturePct` was not in `effectData` and had no effect on the lot
  (see cut-window report).

## What works

- All four gate behaviors promised by the prompt (wet refusal, capacity,
  provenance + hay lot, combustion cap) are live in the settlement path and
  were observed either through the dispatcher or the engine probe.
- Capacity refusal is actionable (`nextStorage`, `enablingTool`) and leaves the
  windrow ready, so the agent can retry in another storage kind.
- Combustion and spoilage are posted as balanced ledger losses on the same
  inventory lot that sale/feed read.

## What is broken or missing

1. **Wet-bale combustion is effectively salvage-only.** Since `cureWindrowDay`
   marks `status: ready` at ≤18 % and `baleForage` refuses ≥22 %, the only
   windrow that can enter the `18 < moisture < 22` combustion-risk band is one
   that is `curing` and salvage-eligible (2+ rain hits or quality ≤60). A normal
   "bale a bit wet" decision is impossible; the agent cannot deliberately take
   a small combustion risk to beat rain.
2. **Sale-side wet block is unreachable for engine-minted lots.**
   `forageLotSaleBlockReason` and `haySiloHeatingRisk` test `moisture >= 22`
   (or >22 with warm holding), but `baleForage` refuses to mint at ≥22, so the
   sale path can never refuse an engine-minted forage lot for moisture. It is
   harmless defence-in-depth but adds no real downside.
3. **`schedule` accepts a bale order before the windrow is ready.** The refusal
   happens only when the work order settles; the schedule call returns `OK` and
   proposes a work order that cannot complete. This wastes an agent turn and
   obscures the prerequisite.
4. **No `hayGrade` for cover_mix.** In `baleForage`, `hayGrade` is only
   computed for `cropId === 'alfalfa' && field.cropStand !== undefined`; a
   cover-mix bale (the only practical seed-1 route) gets no `grade` field on
   the hay inventory lot even though `harvestQualityOverlay`/`baleMustinessGradeCap`
   exist.
5. **Bale order requires manual tractor reconfiguration and refuel.** The same
   `utility_tractor_75` must be switched from `forage_cutter` to
   `baler_hay_equipment` (`configure_machine`) and refuelled; `activate_work_order`
   refuses with `FUEL_EMPTY`/`IMPLEMENT_INCOMPATIBLE` during the probe until
   both are done. This is realistic but is not mentioned in the
   `manage_forage schedule` response.
6. **Quality loss after rain can push a bale to value 6 ¢/kg** (the floor) while
   still allowing the sale; there is no "discard/compost" action for a ruined
   windrow.

## Fixes

- Let `baleForage` allow baling between the safe band and the severe gate
  (or add an explicit `baleWet` intent) and compute the combustion-risk band
  from there; keep the hard refusal at the catalog severe gate (22 %).
- Or, if wet baling is intentionally not a decision, remove the unreachable
  combustion-risk branch and the 22 % sale block, and document that the risk is
  a salvage consequence only.
- Add a pre-settlement readiness check in the `manage_forage schedule` bale
  branch: return `PREREQUISITE` with the current moisture/status and the
  expected ready day rather than creating a doomed order.
- Compute `hayGrade` for all forage crop ids (or at least cover_mix) so the
  ordinary hay lot carries the same quality grade as alfalfa.
- Include machine/fuel readiness in the schedule response when the required
  implement is not configured or the tank is at reserve, with
  `enablingTool: configure_machine|refuel`.
- Add an explicit disposal/compost action for a ruined windrow and surface
  the value floor in `forageAlerts`.
