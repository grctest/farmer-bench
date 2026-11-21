# Constraint 5 — Frost and winterisation

**Verdict: Unguarded for any field with an irrigation system; guarded only in the trivial pure-dryland case (no system ⇒ nothing to burst).** Frost planting gating and the protection outcome exist and are reachable, but the Evening arm resolves one day late, and `winterise_irrigation` books an order the agent cannot activate — so the 65,000¢ burst-pipe charge is unavoidable once a right is bought.

## Intent (design docs)

`lat.md/land-water.md#Irrigation hazards and frost`: `FROST_TENDER_CROPS` lists crops a forecast freeze blocks at planting; `frostPlantingGate` requires an explicit override; `frostProtectionOutcome` caps a protection pass; `winterisationStatus` marks a system overdue past `WINTERISATION_DEADLINE_DAY`; `burstPipeOutcome` charges `BURST_PIPE_REPAIR_COST_CENTS` when an overdue system meets a cold snap. `lat.md/land-water.md#Water operations`: `armFrostProtection` books a priced Evening arm and `advanceWaterOpsNight` resolves it against actual temperature.

## Reality traced in code

| Symbol | Location | Current behavior |
|---|---|---|
| `FROST_TENDER_CROPS`, `frostPlantingGate` | `src/farmbench/engine/water-rights.ts:617-685` | Five tender crops; forecast >2 °C ungated, ≤2 °C requires `override`, ≤0 °C raises failed-stand risk to 0.65. Enforced at planting in `field-work.ts` (v2 solo-diy probe returned `FROST_RISK` with `requiresOverride:true`). |
| `frostProtectionOutcome` | `water-rights.ts:687-698` | Protected: survival `min(1, 0.5 + lift)` where lift 0.2/0.35; cost 18,000¢. Unprotected: survival 1, cost 0. |
| `armFrostProtection` | `src/farmbench/engine/water-operations.ts:109-160` | Charges 18,000¢ at arm time, targets `day+1` (lines 118-145). |
| `advanceWaterOpsNight` | `water-operations.ts:162-202` | Resolves due arms with `frostProtectionOutcome({protectedCrop:true})` (175-178), emits `FROST_PROTECTION_RESULT` notice (179-186), and stamps `frostGuardOrdinal = now` (198). |
| Frost-kill guard check | `src/farmbench/engine/agronomy.ts:889-906` | `guardedLastNight = field.frostGuardOrdinal === now - 1` (894-895) — compares against **yesterday**, while the night pass stamps **today**. |
| `WINTERISATION_DEADLINE_DAY=280`, `BURST_PIPE_REPAIR_COST_CENTS=65_000`, `winterisationStatus`, `burstPipeOutcome`, `hasIrrigationSystem` | `water-rights.ts:512-585` | Pure functions, all correct and testable. |
| Burst check + charge | `src/farmbench/engine/agronomy.ts:534-578,1048-1080` | Night-only, guarded by `hasIrrigationSystem`; one `BURST_PIPE` notice per field-year; posts one balanced `repairs`/`cash` entry of 65,000¢ — **wired, not a dead helper**. |
| `applyWinteriseCompletion` | `water-rights.ts:593-615` | Correctly stamps `winterisedYearIndex`/`winterisedDay` when a `winterise_irrigation` order completes; called from `src/farmbench/engine/crop-completion.ts:1121-1122`. |
| `winterise_irrigation` tool | `src/farmbench/tools/registry/field-work.ts:225-236` → `src/farmbench/tools/registry-work-orders.ts:1278-1312` | Creates a work order via `createOperationWorkOrder`, which does **not** call `maybeActivateCropWorkOrder` — the tool ignores `machine_id`/`operator`. |
| `activate_work_order` capability gate | `src/farmbench/tools/registry-work-order-activation.ts:491-502` | Requires `fleetCaps.has(order.operation)`; catalog `equipment.json` has only `irrigation_pivot → irrigate_run`, no machine with `winterise_irrigation`. |

## Runtime evidence (seed 1, no provider)

`probe-pure.ts`:

```
frostPlantingGate corn_early @1C no override = {"gated":true,"requiresOverride":true,"failedStandRisk":0.3,...}
frostPlantingGate corn_early @-1C override = {"gated":true,"requiresOverride":false,"failedStandRisk":0.65,...}
frostProtectionOutcome -2C protected = {"survivalFactor":0.85,"costCents":18000}
frostProtectionOutcome -2C unprotected = {"survivalFactor":1,"costCents":0}
winterisationStatus day280 not winterised = {"winterised":false,"overdue":false,"dueDay":280}
winterisationStatus day281 not winterised = {"winterised":false,"overdue":true,"dueDay":280}
winterisationStatus day281 winterised d200 = {"winterised":true,"overdue":false,"dueDay":280}
burstPipeOutcome overdue+cold = {"failed":true,"repairCostCents":65000}
burstPipeOutcome winterised+cold = {"failed":false,"repairCostCents":0}
hasIrrigationSystem right = true
hasIrrigationSystem dryland = false
```

`probe2.ts` — Evening arm at day 3, target day 4:

```
manage_water_ops(frost) => OK :: {"id":"FROST-0-3-F-001"}
frostArms = [{...,"armedDay":3,"targetDay":4,"resolved":false}]
after night frostGuardOrdinal = undefined
frost notices = []
next day frostGuardOrdinal = 4 now=5
```

So at the armed night (day 4) the crop has no guard; the guard appears on day 5 (`ordinal 4 === now-1`), i.e. exactly one day late. The `FROST_PROTECTION_RESULT` notice was also absent after the night tick — **needs runtime confirmation** as to which later pass drops it (the v2 scheduler clobber at `index.ts:957,959,1017` appears fixed in this tree).

`probe3.ts` / `probe4.ts` — winterisation:

```
winterise_irrigation => OK :: {"id":"WO-001","operation":"winterise_irrigation",...,"machineId":null,"operatorId":null,"status":"proposed","dueDay":280,...}
orders = [{"id":"WO-001","op":"winterise_irrigation","status":"proposed","machine":null}]
activate_work_order => NO_CAPABLE_EQUIPMENT :: {"operation":"winterise_irrigation"}
orders after activate = [{"id":"WO-001",...,"status":"proposed","machine":null}]
winterised after day = {}
```

## What held / what did not

- **Held:** frost planting gating is enforced through the real planting tool; the protection outcome is bounded; the burst charge is a real, wired ledger posting (not a published-only helper); a pure dryland field with no right/well/pivot has `hasIrrigationSystem === false` and cannot be charged.
- **Did not hold:** the Evening→Night frost arm is off by one day relative to the agronomy guard check, so an agent that correctly arms before a forecast freeze protects the wrong night. More severely, `winterise_irrigation` is a **dead end** — the order is `proposed`, ignores the supplied machine/operator, and `activate_work_order` refuses every `winterise_irrigation` order with `NO_CAPABLE_EQUIPMENT` because no catalog machine advertises that capability. The helper that would stamp winterisation exists and is called on completion, but no reachable path completes the order. No `agent-readiness-v2` scenario documents this dead end (grep for `winteris*`/`burst` in v2 returned nothing); it is new relative to that cross-relevance record.

**Cross-classification:** *guarded* for gating and the charge mechanic; *unguarded* for the two countermeasures a water-limited agent actually needs. See [findings-and-fixes.md](findings-and-fixes.md) F1/F4.
