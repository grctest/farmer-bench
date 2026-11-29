# Findings and fixes — Potato harvester (2-row trailed) (re-audit)

Fixed persona for all evidence: seed `42`, ruleset `standard`, shipped default opening farm, horizon one 365-day crop year (1,460 ticks). No fixed-seed dispatcher probe, no `bun test`, no full check chain and no live model provider were used. No seed-1 or scripted-reference profitability is used as evidence.

**Evidence classes.** **source-verified** = read directly from current `src/`/`lat.md/` at re-audit time (2026-11-28). **source-derived** = deterministic arithmetic over current source literals (proves impossibility, never runtime success). **committed-artifact** = dated repo artifact, not proof of today's behaviour. **runtime-probed** = executed by this auditor — **none in this audit** (no dispatcher run was authorized). **historical** = stale prior-audit content, replaced here after re-verification.

Severity: **Critical** = core-loop blocker / state corruption / harness crash / money mint; **High** = advertised capability dead or materially misleading; **Medium** = partial mechanic, hidden state or material agent friction; **Low** = localized schema/document/helper drift.

## Ranked findings (8) — active counts: Critical 0 · High 0 · Medium 4 · Low 4

#### HARV-01 — Custom hire is generic `combine_harvest`; no potato-lift service and no lifting-window refusal [Medium]

Evidence class: source-verified. `CONTRACTOR_SERVICE_IDS` (`engine/contractor-capacity.ts:32-42`) offers combine_harvest, spraying, hauling, tiling, baling, trucking, till, plant and drill — no potato-lift. `EQUIPMENT_LIFTING_CROP` (`tools/registry/machinery.ts:120-122`) lists only `beet_defoliator_lifter`, so a 35-day potato order that clears day 365 but lands after the lifting window is not refused as `OUTSIDE_LIFTING_WINDOW`..

**Fix:** Add a `potato_harvest` contractor service with its own peak week/pool/rate and a scope check (`engine/contractor-capacity.ts`); add `potato_harvester_2row: 'potato'` to `EQUIPMENT_LIFTING_CROP` (`tools/registry/machinery.ts:120`).

**Positive regression:** At small acreage the custom-hire quote is below ownership amortisation and the agent books a potato-lift service.

**Negative regression:** An out-of-scope crop is refused by the custom-hire booking gate; a late potato order gets `OUTSIDE_LIFTING_WINDOW`.

#### HARV-02 — Full-store preflight covers bushel lots only; a potato (cwt) lot still lifts into a full store [Medium]

Evidence class: source-verified. `engine/crop-completion-harvest.ts:415-463` now checks `storageCapacityAvailable` and, when `availableBinBushels <= 0`, queues the work order with `pausedReason: 'BIN_FULL'`, releases machine/operator and emits a `BIN_FULL` notice with `sell_grain`/`build_structure` enabling tools. The guard is gated on `expectedLotBushels !== null`; potato yields are `cwt/ac` (`catalog/data/crops/potato.json`) and `oilseedLbPerBushel('potato')` is undefined, so the preflight is skipped for this harvester. The stale 'no capacity gate at all' claim is narrowed, not withdrawn..

**Fix:** Extend the completion preflight to cwt/t/root-unit lots using the root-capacity helpers (`engine/storage-logistics.ts#rootOccupancyCwt`, `#storageOverflowBu`) so a full potato store queues the lift with the same `BIN_FULL` code.

**Positive regression:** A full tuber store refuses the lift, queues the order with the stand intact, and a freed store allows it.

**Negative regression:** A refused lift leaves fuel, engine hours, condition and field state unchanged.

#### COMMON-01 — A second purchase of the same equipment id is not refused [Medium]

Evidence class: source-verified. `buy_machine` refuses a repeat `machineId` (`DUPLICATE_MACHINE`) but the `DUPLICATE_EQUIPMENT` branch is gated on `equipmentId === 'milking_parlor'` (`tools/registry/machinery.ts:913-929`). A second order for this equipment id mints a fresh machineId and debits cash again..

**Fix:** Generalise the `DUPLICATE_EQUIPMENT` branch in `src/farmbench/tools/registry/machinery.ts:918-929` to any `equipmentId`, keeping `enablingTool: 'sell_machine'`; preserve used/new only if a second used unit is intentionally legal.

**Positive regression:** Buy one unit -> one asset, one debit; buy the same equipment id again -> `DUPLICATE_EQUIPMENT`, cash and machine count unchanged.

**Negative regression:** Buy a different equipment id after the first -> OK; sell then rebuy -> OK (one asset each time).

#### COMMON-07 — Implement has no onboard tank; the 5 L reserve is enforced on the tractor only [Medium]

Evidence class: source-verified. All equipment rows publish `fuel_capacity_l: null` (`catalog/data/equipment.json`); `catalogFuelStamp` (`tools/registry/machinery.ts:149-169`, called at 1183 and 1813) stamps `fuelTankL` only when catalog `fuel_capacity_l > 0`. `fuelBurnAgainstReserve` (`engine/machinery.ts:1221`) reads the power unit; an 'empty implement tank' is not a state..

**Fix:** Either stamp a tractor-derived `fuelTankL` on the bound implement at configure time, or document in `lat.md/machinery-labor.md` that fuel is tractor-mediated and the implement refuels via its tractor.

**Positive regression:** A fuelled 75/150/200 hp tractor pulls the implement; a dry tractor pauses with `FUEL_RESERVE_INSUFFICIENT`.

**Negative regression:** A tankless implement still binds whenever its tractor is above the 5 L reserve; no implement-only dry state exists.

#### COMMON-02 — Three prompt-cited machinery-system symbols are module-private, not exported [Low]

Evidence class: source-verified. `applyCalibrationConsequences` (`engine/machinery-system.ts:972`), `applyMachineLayUp` (`:1582`) and `runScheduledMaintenance` (`:1765`) are private `function` declarations; only `createMachinerySystem` is exported. All three run internally on the Night pass..

**Fix:** Export the three functions from `src/farmbench/engine/machinery-system.ts`, or correct the citation to the live caller `createMachinerySystem`.

**Positive regression:** Import `applyMachineLayUp` from the cited path in a fixture -> state change and one 8,500¢ post.

**Negative regression:** A Night tick through `createMachinerySystem` still performs lay-up/service/calibration with no duplicate charge.

#### COMMON-03 — `configureToolEntries` is a barrel alias, not a second registration [Low]

Evidence class: source-verified. `tools/registry/machinery.ts:97` re-exports `configureMachineToolEntry` as `configureToolEntries`; `TOOL_REGISTRY` asserts unique tool names. No shadow registration exists..

**Fix:** Document the alias in `lat.md/tool-catalog.md` or rename the canonical export; do not add a second entry.

**Positive regression:** `findTool('configure_machine')` resolves exactly one entry.

**Negative regression:** Registering a second same-named entry throws `duplicate tool name in registry`.

#### COMMON-04 — Auction fees are applied by `auctionSettlement`, not `auctionRealisedGrossCents` [Low]

Evidence class: source-verified. `auctionRealisedGrossCents` (`engine/machinery.ts:1560`) returns gross before fees; 3% commission and 15,000¢ transport are applied by `auctionSettlement` (`:1711`), called from the sell/auction handlers. `lat.md/machinery-labor.md:61` documents the split..

**Fix:** Keep the split; correct the prompt citation and add a regression for net = gross − 3% − 15,000¢.

**Positive regression:** Auction quote: gross from the helper, net from settlement = gross − round(3%) − 15,000¢.

**Negative regression:** Zero realised gross -> net clamped to 0, no negative cash posting.

#### COMMON-05 — Repair downtime is not simply '2 or 4 days' [Low]

Evidence class: source-verified. `repairDowntimeDays` (`engine/machinery.ts:824-852`) = (2 if gain ≤ 20 else 4) + `repairPartsDelayDays` (0 stocked / 2 baseline / 5 peak, `:810-816`) − 1 express − 1 yard, floored at 1..

**Fix:** Update the prompt citation and add a table-driven regression over gain, parts, season, express and vendor.

**Positive regression:** Gain 10, stocked, baseline, dealer, non-express -> 2 days; gain 30, ordered, peak -> 9 days.

**Negative regression:** Gain 0 or vendor other than yard/dealer -> RangeError.


## Now-fixed items (claim re-verified as resolved)

**Post-call invariants (resolved).** `src/farmbench/runner/dispatcher.ts:1579` calls `assertStateInvariants(nextState)` on the post-invoke state and rejects with `VALIDATION_ERROR`/`INVARIANT_VIOLATION`; `engine/tick.ts:103` validates each tick. The stale 'invariants only at effect/tick boundaries' claim is withdrawn. source-verified.

**Lead-window refusal (resolved).** `src/farmbench/tools/registry/machinery.ts:932-945` returns `LEAD_TIME_EXCEEDS_HORIZON` when catalog lead-derived arrival passes day 365. source-verified.

**Crop-scope gate at activation (resolved).** `src/farmbench/engine/scheduler/machine-capability.ts:419,609` return `CROP_SCOPE_MISMATCH` from the verdict shared by activation and scheduler dispatch for harvest/plant orders. source-verified.

**COMMON-06 (resolved).** `recommendationId` is now admitted by the closed provider schema: `src/farmbench/tools/input-schema-fallbacks.ts:870-872` adds it via `DEALER_HANDLER_ARG_KEYS`, `fallbackArgKeysFor` (`:909-928`) feeds `fallbackInputSchema` (`tools/registry.ts:256-268`), and the snake_case alias is normalised in `tools/registry-types.ts:316`. The stale `.json`-fallback claim no longer reproduces. source-verified.

**COMMON-08 (resolved).** A synchronous, provider-visible `lay_up_machine` tool now exists (`tools/registry/machinery-logistics.ts:1114-1270`, registered at `tools/registry/machinery.ts:1977`) with explicit non-destructive codes `NO_COVERED_STORAGE`, `SHED_FAILED`, `SHED_FULL`, `UNKNOWN_IMPLEMENT`, `INSUFFICIENT_FUNDS`, `ALREADY_LAID_UP`, `PREVIEW_ONLY` and a single 8,500¢ ledger post. The stale 'silent night no-op with no enabling code' claim no longer reproduces. source-verified.

## Withdrawn / downgraded historical claims

- COMMON-06 ('recommendationId absent from closed schema') is withdrawn — see resolved list.
- COMMON-08 ('lay-up is a silent night no-op') is withdrawn — see resolved list.
- COMMON-09 ('invariants only at effect/tick boundaries') is withdrawn.
- 'Purchase ordered too late is silently accepted' is withdrawn where the lead gate applies.
- 'Out-of-scope crop is merely warned' is withdrawn: `CROP_SCOPE_MISMATCH` is a hard refusal.
- All line numbers were re-derived from current files at re-audit time.

Every open finding above was re-derived from current source at re-audit time; no finding was carried over on prior-report authority alone.
