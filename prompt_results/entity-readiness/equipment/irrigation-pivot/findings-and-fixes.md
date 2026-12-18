# Findings and fixes — the irrigation pivot (`irrigation_pivot`)

Ranked Critical / High / Medium / Low. Every finding names the exact current file/symbol to change and a paired positive and negative regression scenario. All findings are **source-verified** against the current codebase; none were runtime-probed.

| ID | Severity | Status | Title |
|---|---|---|---|
| PV-01 | High | Open | Configured pivot application rate (`applicationRateMmPerHour`) is never consumed by irrigation settlement |
| PV-02 | High | Open | `hire_contractor` has no irrigation service; no fallback when the pivot is out of service |
| PV-03 | Medium | Open (re-verified from historical PV-WINTER-FEE) | Winter lay-up fee and cold exposure are not gated on delivery/binding, and lay-up does not stand down the burst-pipe check |
| PV-04 | Medium | Open | Tier-T2 qualification is a hidden two-hop prerequisite at acquisition and precedes the `USED_UNAVAILABLE`/`LEASE_UNAVAILABLE` codes |
| PV-05 | Medium | Open | Pivot-to-field binding is optional/partial: `inspect_pivot`, `hasIrrigationSystem` and stale post-sale pivot stamps do not require a delivered installed pivot |
| PV-06 | Low | Open | `sell_machine` lien refusal always names `release_lien`, never `pay_off_lien` before payoff |
| PV-07 | Low | Open | `winterise_irrigation` force-completes its work order in the tool handler, bypassing the scheduler bind/activation gate |

---

## PV-01 — Configured pivot application rate is a dead setting (High)

**Claim.** `configure_machine` records `applicationRateMmPerHour` on the machine, `get_machinery_status` publishes it, and `assertStateInvariants` bounds it — but no settlement path reads it. The water actually applied by an `irrigate_run` work order is the caller-supplied `effectData.mm` passed to `irrigate_field`. An agent that carefully matches a "correct application rate to the ET deficit and soil field capacity" gains nothing, and the advertised "over-application that saturates the root zone" can only be produced by requesting an excessive `mm`, never by a mis-set configured rate. The setting is cosmetic, which is materially misleading.

**Evidence (source-verified).**
- Writer/bounds/display only: `src/farmbench/tools/registry/machinery-configure.ts#configure_machine` (lines ~230–248, ~666, ~812), `src/farmbench/engine/state/invariants.ts` (~1498), `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` (~783).
- No consumer: repository-wide search for `applicationRateMmPerHour` finds only those three files; `src/farmbench/engine/water-rights.ts#applyIrrigateCompletion` derives depth from `effectData.mm` (~1814–1817) and the `irrigate_field` work-order builder stamps `mm` from the caller (`src/farmbench/tools/registry-work-orders.ts#createIrrigateWorkOrder`, ~2424–2438).

**Fix.** `src/farmbench/engine/water-rights.ts#applyIrrigateCompletion` (with a companion read in `src/farmbench/tools/registry-work-orders.ts#createIrrigateWorkOrder`): resolve the bound pivot's persisted `applicationRateMmPerHour` and published application window, and make it the authoritative depth (or an explicit clamp) for `appliedMm`; echo a caller `mm` that differs into `ignoredArgs`/a notice. Where a rate is absent, fall back to the current caller `mm` so legacy runs are unchanged. Add `applicationRateMmPerHour` to the `irrigate_field` effect's disclosed settlement inputs.

**Regression scenarios.**
- Positive: configure the pivot to a 6 mm/h rate, run `irrigate_field` for a 1-hour window, and assert the persisted `IrrigationEventState`/soil-water gain uses 6 mm; assert a stale rate lowers delivered depth through the same authority.
- Negative: a caller `mm` of 500 with a configured 6 mm/h rate must be clamped or refused, must not saturate the root zone silently, and must not mint yield; an unconfigured pivot must keep the legacy caller-depth path without throwing.

---

## PV-02 — No irrigation contractor fallback (High)

**Claim.** The audit requires `hire_contractor` to be a genuine fallback when the pivot is out of service (breakdown, burst, grounding or lay-up). No contractor service covers irrigation: the closed service registries contain till/plant/combine/spraying/hauling/trucking/tiling and no `irrigate_run`/custom-irrigation offering. With the only `irrigate_run`-capable machine down, the agent cannot book replacement watering; the only recovery is repairing the pivot or waiting out a burst window.

**Evidence (source-verified).**
- `src/farmbench/tools/registry/machinery.ts#CONTRACTOR_SERVICES` (~401–411) and `#CONTRACTOR_SERVICE_LABELS` (~415–425) omit irrigation.
- `src/farmbench/tools/registry/advanced-systems.ts#PUBLISHED_CONTRACTOR_SERVICES` (~179–187) omits irrigation.
- `src/farmbench/tools/registry/machinery/hire-contractor.ts#hireContractorToolEntry` validates against that closed set.
- `src/farmbench/engine/scheduler/machine-capability.ts` (~1015–1030) requires the bound machine's own catalog row to carry `irrigate_run`; only `irrigation_pivot` does (`src/farmbench/catalog/data/equipment.json`).

**Fix.** Add `custom_irrigation` to `ContractorService`, `CONTRACTOR_SERVICE_IDS`, `CONTRACTOR_SERVICES`, `CONTRACTOR_SERVICE_LABELS` and `PUBLISHED_CONTRACTOR_SERVICES`, give it a seated `BASE_POOL_CREW_DAYS`/rate in `src/farmbench/engine/contractor-capacity.ts`, and route a `custom_hire` irrigation booking to `src/farmbench/engine/water-rights.ts#applyIrrigateCompletion` using the same state-derived right/well/field-water gates (no caller price). The fallback must be refused with `CONTRACTOR_UNAVAILABLE` + `nextAvailableWeek` when capacity is empty, and must not bypass the burst or water-right gates.

**Regression scenarios.**
- Positive: with the pivot `outOfService`, booking `hire_contractor {service:'custom_irrigation', fieldId, acres}` posts a contractor expense and a real `IrrigationEventState`/soil-water gain, with no pivot hour or wear accrual.
- Negative: a burst field or a field without a water right refuses the contractor irrigation with the same `PIPE_BURST_ACTIVE`/`NO_WATER_RIGHT` code as an owned-pivot pass; an exhausted custom-irrigation pool returns `CONTRACTOR_UNAVAILABLE`, never a price-based overbooking.

---

## PV-03 — Winter lay-up fee and cold exposure are not gated on delivery/binding; lay-up does not stand down the burst (Medium)

**Claim.** Re-verification of the historical PV-WINTER-FEE item: `lay_up_machine` and the automatic Night `applyMachineLayUp` charge `MACHINE_LAY_UP_COST_CENTS` (8,500¢) for any machine record, including an `irrigation_pivot` still inside its 28-day lead (not delivered, not installed on a field). The same missing delivered check lets an undelivered pivot take cold-exposure condition loss. Separately, `lay_up_machine` stamps `machine.laidUp` but never `field.winterisedYearIndex`; the burst consequence is staked only by a `winterise_irrigation` work order (`WINTERISATION_COST_CENTS` 6,000¢). An agent that "winterises the pivot" with `lay_up_machine` therefore still bursts, which is materially misleading given the prompt treats the two tools as one winterisation deadline.

**Evidence (source-verified).**
- `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine` (~1540–1743): checks machine existence, shed, cash, busy and catalog, but never `machineDelivered` or `installedFieldId`.
- `src/farmbench/engine/machinery-system.ts#applyMachineLayUp` (~2442–2565) and `#applyMachineColdExposure` (~2615–2660): no delivered/installed gate; `automatic = true` lays up every machine in freeze season when a shed exists.
- `src/farmbench/engine/machinery.ts#machineDelivered` (~710–718) is the delivered authority and is unused by those paths.
- `src/farmbench/engine/water-rights.ts#winterisationStatus`, `#burstPipeOutcome`, `#applyWinteriseCompletion` (~1062–1254) read `field.winterisedYearIndex`; the sole writer is `src/farmbench/tools/registry-work-orders.ts#createWinteriseIrrigationWorkOrder` (~2583–2587).

**Fix.** In `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine` and `src/farmbench/engine/machinery-system.ts#applyMachineLayUp`/`#applyMachineColdExposure`, refuse/skip a machine where `machineDelivered(machine, yearIndex, day) === false`, and stamp/skip a pivot only with a valid `installedFieldId`. Publish `winterisationAuthority` in `get_machinery_status`/water status stating that `lay_up_machine` protects machine condition only, while `winterise_irrigation` is the burst gate; optionally have a delivered pivot's lay-up also stamp the field winterisation once in the same ledger posting.

**Regression scenarios.**
- Positive: winterising a delivered, installed pivot posts exactly one 8,500¢ line, clears its cold exposure for the year, and (if linked) stands the Night burst check down; a `winterise_irrigation` work order separately posts one 6,000¢ line and stamps `field.winterisedYearIndex`.
- Negative: `lay_up_machine` on an undelivered pivot returns `NOT_DELIVERED` with no cash or condition change; a second lay-up in the same year is a non-destructive `ALREADY_LAID_UP`; skipping both authorities still bursts at the first freeze with one 65,000¢ posting and a live `PIPE_BURST_ACTIVE` stamp.

---

## PV-04 — Tier-T2 qualification is a hidden two-hop prerequisite at acquisition (Medium)

**Claim.** The opening farm has no `labour` seam and no `operatorQualifiedTiers`, so `machineTierAllowedFor(state,'T2')` is false. `buy_machine` and `lease_machine` therefore reject the pivot with `TIER_NOT_QUALIFIED` before reaching the `USED_UNAVAILABLE`/`LEASE_UNAVAILABLE` branches the audit expects an agent to discover. The rejection names `manage_workforce certify`, but `attemptCertification` requires an already employed worker, so the first hop (`hire_worker`) is not named by the buy/lease rejection. This is an observable, recoverable, but materially hidden prerequisite for the entity's only acquisition path.

**Evidence (source-verified).**
- `src/farmbench/engine/equipment-acquisition.ts#machineTierAllowedFor` (~33–45).
- `src/farmbench/tools/registry/machinery.ts#buy_machine` (~853–876) and `#lease_machine` (~1703–1723): tier check precedes used/lease price checks.
- `src/farmbench/engine/scenario.ts#buildStartingState` (~767–816): no `labour` key; no `operatorQualifiedTiers`.
- `src/farmbench/engine/workforce.ts#attemptCertification` (~1032–1045): `UNKNOWN_WORKER`/`WORKER_NOT_EMPLOYED` when no worker exists.

**Fix.** Extend the `TIER_NOT_QUALIFIED` data in both handlers with a second enabling tool (`hire_worker`) when `state.labour?.workers` has no employed hand, and/or expose `operatorQualifiedTiers` as a written seam so a qualification can be granted without a hired worker. Alternatively stamp a documented `equipment_training` worker in the opening scenario. Do not remove the T2 gate itself.

**Regression scenarios.**
- Positive: from the opening state, `buy_machine {equipmentId:'irrigation_pivot', financed:true}` returns a rejection that names both `hire_worker` and `manage_workforce certify`; after hiring and passing the seeded `equipment_training` exam, the same call reaches `INSUFFICIENT_CASH`/financing and then succeeds on order.
- Negative: an unqualified buyer cannot acquire the pivot by supplying `operatorQualifiedTiers` or a certification label as a tool argument; used and lease attempts still resolve to `USED_UNAVAILABLE`/`LEASE_UNAVAILABLE` once qualified, with no cash or asset mutation.

---

## PV-05 — Pivot-to-field binding is optional/partial and stale pivot stamps survive sale (Medium)

**Claim.** `machine-capability.ts#WRONG_FIELD` fires only when `machine.installedFieldId !== undefined`, so a pivot that was never configured can be bound to any field. `inspect_pivot` records `field.pivotUniformityPct` for any field id with no requirement that a delivered, installed pivot exist there; `hasIrrigationSystem` then reports an irrigation system (and the burst/winterisation obligations that follow) from that stamp alone. `sell_machine` removes the machine record but never clears `field.pivotUniformityPct` or the field's winterised/burst stamps, so a sold pivot leaves a phantom irrigation system on the field.

**Evidence (source-verified).**
- `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict` (~338–356): conditional `WRONG_FIELD`.
- `src/farmbench/tools/registry/field-work.ts#inspect_pivot` (~511–568): field existence is the only gate.
- `src/farmbench/engine/water-rights.ts#hasIrrigationSystem` (~1211–1225) and `#applyBurstFromField` (~1190–1204).
- `src/farmbench/tools/registry/machinery.ts#sell_machine` (~1466–1603): removes machine only; no field-stamp cleanup.

**Fix.** Require a delivered pivot with `installedFieldId === fieldId` in `inspect_pivot` and `servicePivot`; make `installedFieldId` mandatory for `irrigate_run`/`winterise_irrigation` binding in `machine-capability.ts`; in `sell_machine`, clear the sold pivot's `field.pivotUniformityPct` (and any pivot-only winterisation stamps when no other system/right remains) through a single state seam.

**Regression scenarios.**
- Positive: configuring a pivot on field A then ordering an irrigation on field B returns `WRONG_FIELD` naming `configure_machine`; after reinstall, the same order binds.
- Negative: `inspect_pivot` on a field with no delivered installed pivot returns `NO_PIVOT_INSTALLED` and writes no `pivotUniformityPct`; selling the only pivot clears the field stamp so a later `winterise_irrigation` returns `NO_IRRIGATION_SYSTEM` rather than charging a phantom fee.

---

## PV-06 — `sell_machine` lien refusal always names `release_lien` (Low)

**Claim.** `sell_machine` returns `SALE_REQUIRES_LIEN_RELEASE` with `enablingTool: 'release_lien'` unconditionally, whereas the finance/land authority names `pay_off_lien` until a payoff artifact exists and `release_lien` afterwards. An agent following the single hint on an unpaid pledge is sent one hop too far.

**Evidence (source-verified).** `src/farmbench/tools/registry/machinery.ts#sell_machine` (~1489–1502) vs `src/farmbench/engine/lender.ts#lienSaleStatusForLot` and `lat.md/land-water.md#Parcels and ownership`.

**Fix.** Reuse `lienSaleStatusForLot`-style branching in `sell_machine`: read `lien.reason`/payoff marker and set `enablingTool` to `pay_off_lien` when no payoff is posted, otherwise `release_lien`.

**Regression scenarios.**
- Positive: sale of a pledged-but-unpaid pivot returns `SALE_REQUIRES_LIEN_RELEASE` naming `pay_off_lien`; after payoff the same call names `release_lien`; after release cash/NAV post once.
- Negative: no branch can be satisfied by a caller-supplied lien artifact argument, and a released lien cannot be re-pledged by replaying the sale.

---

## PV-07 — `winterise_irrigation` force-completes its work order in the tool handler (Low)

**Claim.** When `machineId`/`operatorId` are omitted, `createWinteriseIrrigationWorkOrder` charges 6,000¢ and directly rewrites the just-created work order to `status:'complete'`, `progressPct:100`, then stamps `field.winterisedYearIndex`. The work order never passes resource binding, activation or the scheduler/Night completion hook — the "work orders bind qualified resources" Executed gate is skipped for this path. It is a fixed-installation action, so the effect is correct, but the audit trace records a tool-side completion rather than a scheduler settlement.

**Evidence (source-verified).** `src/farmbench/tools/registry-work-orders.ts#createWinteriseIrrigationWorkOrder` (~2574–2598); contrast `src/farmbench/engine/crop-completion.ts#applyWinteriseCompletion` (~1772) which is the scheduled-completion author.

**Fix.** Either explicitly document this as a synchronous fixed-asset action and stop minting a `complete` work order (post the ledger line and stamp only), or route it through `createOperationWorkOrder` + activation with `requireRunnable:false` and let `applyWinteriseCompletion` be the sole writer of the field stamp.

**Regression scenarios.**
- Positive: a queued winterisation with machine/operator completes at Night and stamps the field through `applyWinteriseCompletion`; the direct path posts one 6,000¢ line and one stamp without a work order claiming unbound resources.
- Negative: a second winterisation in the same crop year returns `ALREADY_CONTAINED` with no second charge; a queued order cannot be force-completed by a replayed tool call.

---

## Resolved since prior audit

These are confirmed current-source facts and are **not** re-reported as open findings:

- **PV-CAL-SCOPE** (prior Low) is resolved: `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS` now includes `irrigation` at `CALIBRATION_INTERVAL_DAYS.irrigation = 180`, and `calibrate_equipment(kind='irrigation')` is live (`src/farmbench/tools/registry/machinery-logistics.ts#calibrateToolEntry`); a stale irrigation debit lowers `field.pivotUniformityPct` via `src/farmbench/engine/machinery-system.ts#applyCalibrationConsequences` (~1327–1355).
- **COMMON-06** is resolved: `recommendationId` is admitted with its snake_case alias in `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` (~1367–1373).
- **COMMON-08** is resolved: `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine` returns explicit `NO_COVERED_STORAGE`/`SHED_FAILED` codes and posts one 8,500¢ line (PV-03 here concerns a different, still-open delivery-gating aspect).
- The "invariants only at effect/tick boundaries" claim is resolved: `src/farmbench/engine/state/invariants.ts#assertStateInvariants` runs on post-invoke state in `src/farmbench/runner/dispatcher.ts` (~1620).
- **F-EQ-02** is resolved: `src/farmbench/engine/machinery-system.ts#applyMachineOdometer` runs in the unconditional Night pass (~671) in every ruleset.
- The no-calibration-seam claim is resolved (see PV-CAL-SCOPE above).

No runtime probe was performed; all resolved items are source-verified, not runtime-probed.

Back to the [pack index](README.md).
