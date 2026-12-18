# Stage 3 — Drainage assist

**Stage verdict: Fully functional** at the engine/settlement level, with the
CT-01 caveat that reopening is not honoured by every field-pass gate. Tile
installation posts cash once; outlet block/unblock, controlled drainage, storm
blowout, notice, repair work order and condition restoration are all live.
**Evidence class: source-verified**; runtime not re-probed.

## Public surface, registration, availability

| Tool / action | Exact source symbol | Registry | Phase / domain |
|---|---|---|---|
| `install_tile` | `tools/registry/field-work.ts#fieldWorkToolEntries` L1382 | order 19 | `M/A/E` / `field_work` |
| `manage_water_ops` (`outlet`, `block`, `unblock`, `status`) | `tools/registry/water-operations.ts#waterOpsToolEntries` L85 | order 105.1 | `M/A/E` / `water` |
| `repair_tile` | `tools/registry/infrastructure.ts#infrastructureToolEntries` L1044 | order 60.02 | `M/A/E` / `operations` |
| `get_drainage_status` | `infrastructure.ts` L954 | order 60.01 | `*` / `operations` |

The prompt's map names `infrastructureToolEntries` as the owner of
`install_tile`; in the current source `install_tile` is owned by
**`field-work.ts`** (a moved symbol). The current owner is used here per the
prompt's instruction. No duplicate registration found.

## Exact schema / arguments observed

- `install_tile`: `fieldId`/`field_id`; `spacingM`, `depthM`,
  `drainageCoefficientMmPerDay`, `wetSpotFraction`, `waterwayFraction`,
  `tileCondition`, `waterwayCondition` are **echoed in `ignoredArgs`**
  (field-work.ts L1423–1431) — the system is the fixed `DEFAULT_TILE_SYSTEM`.
- `manage_water_ops`: hand-written closed `waterOpsInputSchema` (water-operations.ts
  L46–56) with `action`/`verb` ∈ `frost|trough|heater|pivot|outlet|block|unblock|
  status|winterise`; `outlet` requires `mode` ∈ `free|controlled`; `block`/`unblock`
  require `fieldId`/`field_id`.
- `repair_tile`: `fieldId`/`field_id`; no caller cost accepted.

## Handler → engine mutation → Night caller

| Step | Exact source symbol | What happens |
|---|---|---|
| Install | `field-work.ts#install_tile` L1388–1500 | Rejects missing/already-tiled/frozen (`soil.temperatureC <= 0`) fields; `installTile` (tile-drainage.ts L161) stamps `tileInstalled`, `tile`; cost `tileInstallationCostCents(acres, system)` (L1449); cash checked (`INSUFFICIENT_FUNDS` → `borrow_operating_line`); `postLedgerEntry` debits `structures`, credits `cash` (L1461–1473). No second charge on replay: already-tiled refusal. |
| Daily drainage | `tile-drainage.ts#dailyTileDrainageMm` L206, `#tileDrainageForSoilWater` L230 | `effectiveDrainageCoefficientMmPerDay` L185 applies condition × blowout(0.15) × blocked outlet(0.25) × control × asset-service derate; drainage = min(excess, coefficient × hours/24). |
| Live soil writer | `engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil` L300–326 | Quarter-day flux uses `tileDrainageForSoilWater(..., hours: 6)` and `updateSoilWithFlux`; L327–339 emits one deduped `NOTICE-DRAINAGE-NIGHT-*` per field-night. This is the sole writer of tile drainage to soil water. |
| Outlet control / block | `water-operations.ts` L281–345 → `engine/water-operations.ts#setDrainageOutlet`/`#setDrainageBlocked` + `tile-drainage.ts#setOutletBlocked` L171 | `outlet` sets `free|controlled`; `block`/`unblock` writes `outletBlocked` and returns `enablingTool: manage_water_ops action:unblock|block`. |
| Blowout | `tile-drainage.ts#tileBlowoutProbability` L466, `#stormTileBlowoutProbability` L518, `#applyTileBlowout` L573 | Storm roll on `weather` stream in `agronomy-field-weather.ts` L173–248; sets `tileBlowout: true`, `outletBlocked:false`, condition ×0.6/×0.7; emits `NOTICE-TILE-BLOWOUT-*` (`TILE_BLOWOUT`) and queues a `construct`/`repair_tile` work order with engine-derived `repairCostCents`. |
| Repair | `infrastructure.ts#repair_tile` L1050–1130; `tile-drainage.ts#repairTileBlowout` L592; `crop-interventions.ts#applyTileRepairCompletion` L178–214 | Refuses `NO_BLOWOUT`; cost `tileBlowoutRepairCostCents` (8% of install cost, L560–570); cash guard; posts ledger; restores `tileBlowout:false`, `outletBlocked:false`, `tileCondition ≥ 0.9`; completes any bound repair order with cost 0 (no double charge). |
| Night gain/maintenance | `tile-drainage.ts#drainageNightEffects` L750–789 via `engine/automation.ts#advanceDrainageNight` L347–394 | Persists `trafficabilityGain` (= `drainageTrafficabilityGain` L369, capped 0.25) and decayed condition; posts annual maintenance once on day 1. `tileReopensField` L388–429 uses the persisted gain (derated by blowout/block) and refuses frozen ground. |

## Persisted state, invariants, observation, settlement

- **State:** `field.drainage` (`FieldDrainage`) carries `tileInstalled`, `tile`,
  `tileCondition`, `tileBlowout`, `outletBlocked`, `outletControl`,
  `outletSetDay`, `waterwayFraction/Condition`, `pondDepthMm`,
  `trafficabilityGain`. `assertFieldDrainage` (tile-drainage.ts L432) bounds
  fractions/gains; `engine/state/invariants.ts#assertStateInvariants` L143 calls
  `assertDrainageState`; `invariants-extra.ts` L2288–2302 bounds
  `trafficabilityGain ≤ 0.25`.
- **Observation:** `get_drainage_status` (infrastructure.ts L954) and
  `get_drainage_risk` (observability.ts L2449) publish the same persisted fields;
  `get_drainage_risk` sets `enablingTool` to `repair_tile` or `install_tile`
  (L2511–2512).
- **Ledger/NAV:** install debits `structures`/credits `cash` (field-work.ts
  L1461–1473); repair debits `structures`/credits `cash` (infrastructure.ts
  L1072–1084); `computeNav` (`engine/scoring.ts#computeNav` L1032) includes
  structures (forced haircut 0.5, L1057). Tile itself has no direct NAV bucket;
  its value is realised through soil water → yield/grade, not a sale.
- **Enabling tool:** notices name `repair_tile` / `manage_work_windows` through
  `observe-alerts.ts#noticeEnablingTool` (L4562+).

## Gate assessment

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass — one entry per action; `manage_water_ops` closed action enum | Registry entries above |
| Reachable | Pass — cash guards with named enabling tools; `M/A/E` only; Night mutations locked | Handlers |
| Executed | Pass — install/drain/blowout/repair route to named engine helpers with live callers | L1388–1500, L173–248, L1050–1130 |
| Effective | Pass — soil water pool changes via the sole writer; blowout derates coefficient/gain | `tileDrainageForSoilWater`, `effectiveDrainageCoefficientMmPerDay` |
| Observable/recoverable | Pass — status reads, blowout notice, repair work order, block/unblock enabling hints | Notices + status tools |
| Settled/durable | Pass — once-per-install/repair guards, balanced postings, invariants | `postLedgerEntry`, `assertDrainageState` |
| Repeatable/economical | **Partial** — a second damp cycle works, but reopening is not honoured by all gates (CT-01); repair cost is 8% of install | Above |

## Material claims

- **source-verified**: the entire install → drain → blowout → notice → repair
  chain and its Night callers; the 0.15/0.25 blowout/block derates; the 0.25
  trafficability-gain cap.
- **not re-probed**: no dispatcher call or seeded replay was executed.
- **historical**: CT-03 (prior audit) is resolved; see README "Resolved since
  prior audit".
