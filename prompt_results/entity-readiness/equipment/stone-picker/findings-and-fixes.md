# Findings and fixes — Stone picker (re-audited)

Persona fixed for all evidence: seed `42`, ruleset `standard`, shipped default opening farm, horizon one 365-day crop year (1,460 ticks). No dispatcher probe was authorized or run; no seed-1 or reference-profitability figure is used as evidence.

**Evidence classes** — **source-verified**: read directly from current `src/`/`lat.md/` at re-audit time (2026-11-28). **source-derived**: deterministic arithmetic over current source literals (can prove impossibility, never runtime success). **committed-artifact**: dated repo artifact (README/CHANGELOG/lat.md), not proof of today's behaviour. **runtime-probed**: executed by this auditor — **none in this audit**. **historical**: stale prior-audit content, replaced here after re-verification.

Severity: Critical = core-loop blocker/state corruption/money mint; High = advertised capability dead or materially misleading; Medium = partial mechanic, hidden state or agent friction; Low = localized schema/document/helper drift.

## Ranked findings (10)

#### STONE-01 — Stone affects harvest dockage and damage, not `potatoBlightQuality` itself [Medium]

Evidence class: source-verified. `potatoBlightQuality(pressure)` (engine/crop-quality.ts:93-96) is a blight-only curve. Stone is priced at settlement by `stoneBruiseDockagePct` × `stoneDockageSensitivityForCrop` (engine/crop-completion.ts:1735-1740) and by `stoneDamageProbability` (line 2447), and folded into `potatoFieldCureForecast` (crop-quality.ts:205-228). The prompt's direct stone→blight link is indirect through persisted field state.

**Fix:** Document the indirect path in lat.md/crops.md, or add a stone term to `potatoBlightQuality` and update every caller and forecast together.

**Positive regression:** Two fields with identical blight but different stone load settle at different dockage.

**Negative regression:** A cleared field (stone 0) and a stony field with identical blight produce identical `potatoBlightQuality` output.

#### STONE-02 — Below-ceiling gate now exists, but is skipped when `stoneLoad` is undefined [Low]

Evidence class: source-verified. `createOperationWorkOrder` refuses `stone_pick` below the crop ceiling with `BELOW_STONE_CEILING` (tools/registry-work-orders.ts:349-360) — this resolves the old 'consequence-free pass' claim for fields that publish a stone load. The guard is conditional on `field.stoneLoad !== undefined`; `applyFieldOperationCompletion` then computes `Math.max(0, Math.min(3, load ?? 0) - 1)` (crop-operations.ts:1552-1565) and can trample a young stand on a field with no stone seam (yieldPotential × 0.97).

**Fix:** Refuse `stone_pick` when `field.stoneLoad === undefined` as well (registry-work-orders.ts:351), with the same enabling tool; keep the trample penalty for above-ceiling fields.

**Positive regression:** Load 3 with potato ceiling 2 -> allowed; load 2 -> BELOW_STONE_CEILING; undefined load -> refused.

**Negative regression:** A mature stand on an above-ceiling field loses exactly one stone class and no yield potential.

#### COMMON-01 — A second purchase of the same equipment id is not refused [Medium]

Evidence class: source-verified. `buy_machine` refuses a repeat `machineId` (`DUPLICATE_MACHINE`, registry/machinery.ts:998) and dedupes only `milking_parlor` (`DUPLICATE_EQUIPMENT`, lines 1001-1011). A second order for this equipment id mints a fresh id and debits cash again. The prompt's 'refuses a second purchase' is false.

**Fix:** Generalise the `DUPLICATE_EQUIPMENT` branch in `buy_machine` (src/farmbench/tools/registry/machinery.ts:1000-1011) to any `equipmentId`, keeping the `enablingTool: 'sell_machine'` payload; preserve the used/new distinction only if a second used unit is intentionally legal.

**Positive regression:** Buy one unit (OK, one owned machine, one debit); buy the same equipment id again -> DUPLICATE_EQUIPMENT with unchanged cash and machine count.

**Negative regression:** Buy a different equipment id after the first -> OK; sell the first then rebuy -> OK (single asset each time).

#### COMMON-06 — `recommendationId` on `buy_machine` is handler-only, absent from the closed provider schema [Medium]

Evidence class: source-verified. `buy_machine` reads and validates `recommendationId` (registry/machinery.ts:1041-1086: unknown, stale, mismatched), but the closed fallback key list for `buy_machine` in `src/farmbench/tools/input-schema-fallbacks.json` omits both `recommendationId` and `recommendation_id`. `exportToolSchemas` (registry.ts:802-820) publishes that closed set, so a provider-driven call cannot reach the advice-consumption path.

**Fix:** Add `recommendationId` and its snake_case alias to the `buy_machine` key list in src/farmbench/tools/input-schema-fallbacks.json and regenerate the schema manifest.

**Positive regression:** Provider call with a fresh, matching persisted recommendation id -> passes validation, debits once, returns recommendationConsumed.

**Negative regression:** Stale or mismatched id -> STALE_ADVICE / VALIDATION_ERROR with no cash debit.

#### COMMON-07 — Implement has no onboard tank; the 5 L reserve is enforced on the tractor only [Medium]

Evidence class: source-verified. All eight catalog rows publish `fuel_capacity_l: null`. At acquisition `fuelTankL` is stamped only for irrigation (registry/machinery.ts:1268-1276) and loader families (`loaderFuelStamp`, line 1277). `fuelBurnAgainstReserve` (machinery.ts:1221-1241) and the activation fuel gate therefore read the power unit's litres; an 'empty implement tank' is not a modelled state for this implement.

**Fix:** Either stamp a tractor-derived `fuelTankL` on the bound implement at configure time, or document in lat.md/machinery-labor.md that fuel is tractor-mediated and the implement refuels through its power unit.

**Positive regression:** A fuelled 75/150/200 hp tractor pulls the implement and the order progresses; a dry tractor pauses with FUEL_RESERVE_INSUFFICIENT.

**Negative regression:** A tankless implement still binds and works whenever its tractor has more than the 5 L reserve; no implement-only dry state exists.

#### COMMON-08 — Night lay-up needs a covered shed and an explicit request in `standard`, and skips silently without one [Medium]

Evidence class: source-verified. `applyMachineLayUp` (engine/machinery-system.ts:1582-1679) requires `layUpRequested === true` under `standard` (lines 1587, 1593), a serviceable `machine_shed` from `coveredShedForNightLayUp` (lines 1567-1580, 1595-1596), and an idle machine (1598-1603). The 8,500¢ post (MACHINE_LAY_UP_COST_CENTS, line 1496; post at 1611-1628) happens only when those gates hold; otherwise the pass is a silent no-op.

**Fix:** Make `lay_up_machine` return explicit `NO_COVERED_SHED` / `NOT_REQUESTED` codes (engine/machinery-system.ts) and publish the shed prerequisite through `buildObservation` / `get_machinery_status`.

**Positive regression:** With an owned serviceable machine_shed and a requested lay-up, Night posts 8,500¢ once and stamps laidUp/layUpYearIndex.

**Negative regression:** With no shed (or no request in standard), Night posts nothing and the unit remains bindable; the agent sees an enabling code.

#### COMMON-02 — Three prompt-cited machinery-system symbols are module-private, not exported [Low]

Evidence class: source-verified. `applyCalibrationConsequences` (machinery-system.ts:972), `applyMachineLayUp` (1582) and `runScheduledMaintenance` (1765) are private `function` declarations; only `createMachinerySystem` is exported (line 218). All three are live internally through the Night system, but cannot be imported at the cited path.

**Fix:** Export the three functions from src/farmbench/engine/machinery-system.ts, or correct the citation/prompt to the live caller `createMachinerySystem`.

**Positive regression:** Import `applyMachineLayUp` from the cited path in a unit fixture and call with a clock -> state change and one 8,500¢ post.

**Negative regression:** A Night tick through `createMachinerySystem` still performs lay-up, service and calibration with no duplicate charge.

#### COMMON-03 — `configureToolEntries` is a barrel alias, not a second registration [Low]

Evidence class: source-verified. registry/machinery.ts:128 re-exports `configureMachineToolEntry` as `configureToolEntries`; TOOL_REGISTRY asserts unique tool names. No shadow or placeholder registration exists for configure_machine.

**Fix:** Document the alias in lat.md/tool-catalog.md or rename the canonical export; do not add a second tool entry.

**Positive regression:** `findTool('configure_machine')` resolves exactly one entry with action 'configure'.

**Negative regression:** Registering a second entry with the same name throws `duplicate tool name in registry`.

#### COMMON-04 — Auction fees are applied by `auctionSettlement`, not by `auctionRealisedGrossCents` [Low]

Evidence class: source-verified. `auctionRealisedGrossCents` (engine/machinery.ts:1560-1616) returns gross = book × condition × hours × age × ±10% noise. The 3% commission and 15,000¢ transport are applied by `auctionSettlement` (lines 1711-1730), called from the sell/auction handlers. The prompt's single-function attribution is inaccurate; the split is documented in lat.md/machinery-labor.md.

**Fix:** Keep the split; correct the prompt/docs to cite `auctionSettlement` for fees and add a regression asserting net = gross − 3% − 15,000¢ (floored at zero).

**Positive regression:** Auction quote with known book/condition: gross from the helper, net from settlement = gross − round(3%) − 15,000¢.

**Negative regression:** Zero realised gross -> net clamped to 0 and no negative cash posting.

#### COMMON-05 — Repair downtime is not simply '2 or 4 days' [Low]

Evidence class: source-verified. `repairDowntimeDays` (engine/machinery.ts:824-852) = (2 if conditionGain ≤ 20 else 4) + `repairPartsDelayDays` (0 stocked / 2 baseline / 5 peak, lines 810-816) − 1 express − 1 yard, floored at 1. The prompt's flat '2 or 4 days' omits parts delay and discounts.

**Fix:** Update the prompt citation and add a table-driven regression over conditionGain, partsInStock, peakSeason, express and vendor.

**Positive regression:** Gain 10, stocked, baseline, dealer, non-express -> 2 days; gain 30, ordered, peak -> 4+5 = 9 days.

**Negative regression:** Gain 0 -> RangeError; vendor other than yard/dealer -> RangeError.

## Now-fixed items (claim re-verified as resolved)

### COMMON-09 (resolved)

Invariants after each tool call. src/farmbench/runner/dispatcher.ts:1509-1520 now calls `assertStateInvariants(nextState)` on the post-invoke state and rejects with `VALIDATION_ERROR`/`INVARIANT_VIOLATION`. The stale claim that only effect/tick boundaries validate is no longer true. Evidence: source-verified.

### Below-stone-ceiling gate (resolved for fields with a stone load)

Consequence-free pick below the ceiling. src/farmbench/tools/registry-work-orders.ts:349-360 returns `BELOW_STONE_CEILING`; residual undefined-load case retained as STONE-02. Evidence: source-verified.

## Withdrawn / downgraded historical claims

- COMMON-09 ('invariants only at effect/tick boundaries') is withdrawn: dispatcher.ts:1513 now validates post-invoke state.
- 'Purchase ordered too late is silently accepted' is withdrawn where a lead gate exists (see now-fixed list).
- 'Out-of-scope crop is merely warned' is withdrawn: `CROP_SCOPE_MISMATCH` is a hard activation refusal.
- Stale audit line numbers were re-derived from current files; all symbols above were located again at re-audit time.
