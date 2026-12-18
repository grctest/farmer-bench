# Stage 2 — Wait-or-go

**Stage verdict: Partially functional.** The default refusal and the explicit
`trafficOverride:true` path are live, and mud wear/fuel really settle. But the
gate is not shared: `field.trafficable` (the agronomy-computed flag) is used by
harvest, spray's window block and scheduler dispatch, while `plant_field` adds
a raw `soilTrafficabilityReason` check and `start_work_order`/`spray_field`
booking adds a raw `isTrafficable(field.soil)` work-window gate. Drainage
reopening is therefore honoured by some verbs and refused by others. **Evidence
class: source-verified**; runtime not re-probed.

## Public surface, registration, availability

| Tool / action | Exact source symbol | Registry | Phase / domain |
|---|---|---|---|
| `plant_field` | `tools/registry/field-work.ts#fieldWorkToolEntries` L291 | order 11 | `*` / `field_work` |
| `spray_field` | `field-work.ts` L370 | order 15 | `M/A/E` / `field_work` |
| `harvest_field` | `field-work.ts` L646 | order 17 | `*` / `field_work` |
| `start_work_order` (`operation=till` default) | `tools/registry/scheduler.ts#schedulerToolEntries` L342 | order 10 | `M/A/E` / `scheduler` |
| `activate_work_order` | `scheduler.ts` L388 | order 12 | `M/A/E` / `scheduler` |
| `resume_work_order` / `pause_work_order` | `scheduler.ts#resume_work_order` L1312 (order 45), `#pause_work_order` L457 (order 13) | order 45 / 13 | `M/A/E` / `scheduler` |

`plant_field` and `harvest_field` are phase `*` but dispatcher Night guards
reject mutations in the non-interactive Night window; `M/A/E` entries are
phase-locked by `isToolAvailableInPhase`. No duplicate registration found.

## Exact schema / arguments observed

- `plant_field`: `fieldId`/`field_id`, `crop`/`crop_id`, `seed_units`/`seedUnits`,
  `machine_id`/`machineId`, `operator`, `replant`, `trafficOverride`,
  `zoneId`/`zones[]`; hand-written `schemaWithExtraArgs('plant_field',
  'field_work', ZONE_SCOPE_PROPERTIES)` (field-work.ts L298–302).
- `spray_field`: `fieldId`, `product_id`, `rate_l_ac`, `trafficOverride`, ticket
  and strict-label options; `closedWindowBlock(state, fieldId, 'spray')` runs
  first (field-work.ts L385).
- `harvest_field`: `fieldId`, `headerId`, combine settings,
  `mismatchOverride`, `frostOverride`/`forecastMinC`, `trafficOverride`,
  `use:'forage'`, zone scope (field-work.ts L654–679); `closedWindowBlock(...,
  'harvest', input['trafficOverride'] === true)` at L683–688.
- `start_work_order`: `operation`, `fieldId`, `depthCm` 0.1–20, `passes` 1–3,
  `trafficOverride`, `requiredAttachmentId`, `attachmentKind` (scheduler.ts
  L348–367); defaults to `till` at L370.

## Handler → gate → engine mutation

| Verb | Default-refusal gate (exact source) | Override path | Extra settlement |
|---|---|---|---|
| `plant_field` | `registry-work-order-planting.ts#createPlantingWorkOrder` L886–889 refuses when `(!field.trafficable \|\| soilTrafficabilityReason(field.soil) !== 'trafficable') && !trafficOverride` | `trafficOverride` read at L672, stamped L1421/L2153 | `crop-completion.ts#applyPlantCompletion` L1202–1225 persists compaction; `machinery.ts#weatherWearMultiplier` L179–201 / `#terrainFuelUplift` L205–224 price mud/frozen/forced |
| `harvest_field` | `field-work.ts#closedWindowBlock` L195 uses `trafficOverride \|\| field.trafficable`; `registry-work-order-harvest.ts` L298 and L685 refuse `!field.trafficable && !trafficOverride` | `trafficOverride` at harvest L239/L683 | Same mud/fuel machinery path; work window `WORK_WINDOW_CLOSED` with reason + enabling tool |
| `spray_field` | `closedWindowBlock` (L195) **plus** `registry-work-orders.ts#createOperationWorkOrder` L1058–1062 `workWindowGateForOrder(state, operation, isTrafficable(field.soil) \|\| trafficOverride)` | `trafficOverride` at L830 | Chemical consumed once via spray work order; label gates independent |
| `start_work_order` (till) | `createOperationWorkOrder` L1058–1062 raw `isTrafficable(field.soil)`; tillage conflict at L967–977 | `trafficOverride` L830, stamped into `till_soil` effect at `planTillEffect` L449–457 | `crop-operations.ts#applyFieldOperationCompletion` L1833–1956 writes residue/compaction; scheduler posts fuel/wear |

### The shared flag and its producers/consumers

- **Producer:** `src/farmbench/engine/agronomy.ts#createAgronomySystem` L1457–1472
  sets `soilTrafficable = isTrafficable(soil) || (drainage && tileReopensField(...))`;
  `trafficable = !floodActive && (soilTrafficable || field.trafficOverride === true)`;
  persisted as shorthand `trafficable,` at L1562. This is the **only** writer of
  `field.trafficable` (source-verified repository-wide search; opening sets it
  `true` at `engine/scenario.ts#buildStartingState` L715).
- **Consumers of the shared flag:** `field-work.ts` L195, `registry-work-order-harvest.ts`
  L298/L685, `scheduler/index.ts#workWindowGateForDispatch` L604 and dispatch
  guards L971/L1249/L1811/L1889, `registry/work-windows.ts` L48, and
  `observability.ts` L588/L2395/L2831.
- **Consumers of a raw, *different* signal:**
  `registry-work-order-planting.ts` L886–889 (`soilTrafficabilityReason`) and
  `registry-work-orders.ts` L1058–1062 (`isTrafficable` only). Neither consults
  `tileReopensField`, so a drained/reopened yet still-wet field is refused by
  planting and generic/till booking while harvest and dispatch accept it. **CT-01.**

### Override recovery and cost

- `trafficOverrideFor(order)` in `scheduler/index.ts` L588–592 reads
  `order.trafficOverride || order.effectData?.trafficOverride`.
- `machinery.ts#weatherWearMultiplier` L194–200: mud 2.5×, frozen 1.6×, then
  ×1.5 when forced; `#terrainFuelUplift` L220–222 adds 0.15 mud / 0.05 frozen
  plus 0.10 forced. `machinery-system.ts` L287–365 suppresses the frozen-pause
  for disclosed overrides so the priced wear pass can run.
- There is **no** capability, certification, variance, cash reserve or logged
  reason prerequisite for setting `trafficOverride:true` anywhere on the tool
  path. **CT-02.** `field.trafficOverride` (read at `agronomy.ts` L1471) is
  never written. **CT-05.**

### Activation / resume recovery

`activate_work_order` (`scheduler.ts` L394–451) runs `autoResumeDecision` for
paused orders; closed weather windows cancel with `WEATHER_WINDOW_CLOSED` and a
`sunkCostCents` report, other holds return the decision code.
`scheduler/carry-over.ts#autoResumeDecision` holds on smoke/lightning/
trafficability with an enabling tool, never auto-resumes an operator pause, and
manual resume re-binds a qualified operator (`scheduler.md#Carry-over and
resume`, source-verified). Work-order ids come from a persisted high-water
sequence (`allocateWorkOrderId`), so rejected proposals cannot reuse an id.

## Gate assessment

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass — one entry per verb; `trafficOverride` in schemas/fallbacks (`input-schema-fallbacks.ts` L931, L1447) | Registry symbols above |
| Reachable | Pass — cash/inventory/capability gates are state-derived; no hidden prerequisite for override | `createOperationWorkOrder`, `createPlantingWorkOrder` |
| Executed | **Partial** — default refusal is real on every verb, but the deciding signal differs by verb (CT-01) | L195 vs L886–889 vs L1058–1062 |
| Effective | Pass — mud/frozen/forced wear and fuel settle through `machinery.ts` | L179–224 |
| Observable/recoverable | Pass — `WORK_WINDOW_CLOSED`, `TRAFFICABILITY`, `TILLAGE_SYSTEM_CONFLICT`, `activate_work_order`/`install_tile` hints | Handlers; `observe-alerts.ts#noticeEnablingTool` L4562+ |
| Settled/durable | Pass — work-order ids single-shot; ledger balanced by `postLedgerEntry` (L150) | `scheduler/index.ts`, `ledger.ts` |
| Repeatable/economical | **Partial** — second cycle works, but a drained field's reopening is inconsistently usable (CT-01) and forcing has no prerequisite (CT-02) | Above |

## Material claims

- **source-verified**: the four gate implementations and their exact signals;
  the override's 2.5×/1.6×/1.5× wear and +0.15/+0.05/+0.10 fuel arithmetic.
- **not re-probed**: no dispatcher call confirmed a refusal or acceptance;
  reachability/effect are inferred from static code.
- **historical**: prior mud-trafficability audit's F17/F18/F21/F22 were
  consulted only as leads; current source re-derived independently.
