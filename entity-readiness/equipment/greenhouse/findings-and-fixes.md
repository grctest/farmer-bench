# Findings and fixes — Greenhouse seam

Ranked source-verified findings. Every finding names an exact file/symbol fix and a positive and negative regression scenario. Evidence class for all: **source-verified** (no runtime probe). Economic claims are explicitly **not verifiable** from source alone.

Severity: Critical = core-loop blocker, state corruption, harness crash or money mint; High = advertised capability dead, materially misleading, economically exploitable or major compliance gap; Medium = partial mechanic, hidden state or material agent friction; Low = localized schema/document/helper drift.

---

## GH-01 — Critical: selling a protected structure leaves the climate and structure field seams live (no disable path)

`buildProtectedStructure` writes three representations of one asset: `field.protectedStructure`, `state.structures[]` (NAV/repair/sale), and `extendedSystems.protectedStructures[]` (nightly energy). `manage_greenhouse action=enable` then adds `field.greenhouseClimate`. `sell_structure` removes only the entry from `state.structures` (`structures.ts:164`); it never clears `field.protectedStructure`, `field.greenhouseClimate`, or `extendedSystems.protectedStructures`. There is **no `disable` action** in `greenhouseToolEntries` (switch at `greenhouse.ts:48`: enable/climate/scout/beneficials/status only). After a sale the agent keeps `protectedYieldFactor` (`protected-cultivation.ts:126`), `frostBufferC` (`:92`), the disease-suppressing climate seam (`greenhouse-climate.ts:128`) and the opportunity/alerts, while `advanceProtectedNight` keeps charging nightly energy (`protected-cultivation.ts:224`) for a sold asset. `assertGreenhouseState` (`invariants-extra.ts:849`) bounds climate values but never requires an owning structure; `assertStateInvariants` never cross-checks `state.structures` against `extendedSystems.protectedStructures`. This is money-mint-adjacent (cash from sale plus retained production benefits) and a durable state inconsistency.

**Fix:** add `case 'disable'` to `tools/registry/greenhouse.ts#greenhouseToolEntries` that clears `field.greenhouseClimate` and `field.protectedStructure` and removes the matching `extendedSystems.protectedStructures` entry through one helper; make `tools/registry/structures.ts#structuresToolEntries` (`sell_structure`) call that helper for the sold structure's field before removing the asset; extend `engine/state/invariants-extra.ts#assertGreenhouseState` to reject a climate seam whose field has no `protectedStructure`, and add a cross-check that `extendedSystems.protectedStructures[].id` is present in `state.structures`.

- Positive regression: build a greenhouse, enable climate, `sell_structure`, then read `get_protected_structure_status` and `manage_greenhouse status` — the field has no climate, no protected yield factor, no further energy postings, and cash/NAV post once.
- Negative regression: `sell_structure` on a structure with an active work order or stored inventory still returns `PRECONDITION_FAILED` (`structures.ts:90`); an unknown or already-sold structure returns `UNKNOWN_STRUCTURE`; `assertStateInvariants` throws if a climate seam is orphaned.

---

## GH-02 — High: no greenhouse controller failure, service or breakdown path

Stage 6's defining mechanic does not exist. `setGreenhouseClimate` (`greenhouse-climate.ts:93`) accepts any of `vent|heat|closed` in any state; the `greenhouseClimate` shape (`state/field-state.ts:47-57`) has no fault/failed/outOfService field; there is no roll that fails a heater/vent/sensor, no `controllerFault` state, no service work order, and `greenhouseAlerts` (`:338`) emits only humidity/scout alerts. A broken controller therefore cannot drive the climate off-target through a failure path, and there is no repair or service tool for a climate controller (`repair_structure` at `machinery-repair.ts:300` targets `state.structures` condition only, not the climate seam).

**Fix:** add a bounded `fault?: { readonly kind: 'heater'|'vent'|'sensor'; readonly untilDay: number }` to `FieldState.greenhouseClimate` (`state/field-state.ts:47`), a nightly failure roll inside `engine/greenhouse-climate.ts#advanceGreenhouseNight`, rejection of the faulted mode in `setGreenhouseClimate`, a `service` action in `tools/registry/greenhouse.ts#greenhouseToolEntries` that posts a parts/labour ledger entry and clears the fault, and a specific alert id (e.g. `greenhouse:fault:${fieldId}`) in `engine/greenhouse-climate.ts#greenhouseAlerts`. Validate the fault bounds in `engine/state/invariants-extra.ts#assertGreenhouseState`.

- Positive regression: with a heater fault, `setGreenhouseClimate mode=heat` returns `CONTROLLER_FAULT`; nights drive the setpoint off-target and raise `humidityPct`/disease; `manage_greenhouse action=service` clears the fault and posts one ledger entry; `buildObservation` surfaces the fault alert with an enabling tool.
- Negative regression: a healthy controller accepts all three modes; a second service claim in the same tick returns `ALREADY_SERVICED` and posts no cash; a fault with an unknown kind fails closed in invariants.

---

## GH-03 — High: beneficial release has no active-crop or species-to-crop gate and silently coerces an invalid id

`tools/registry/greenhouse.ts#greenhouseToolEntries` action `beneficials` (`:94-117`) computes `beneficialId = isBeneficialId(requested) ? requested : 'lady_beetle'` (`:97-99`) — an invalid explicit id is silently replaced, not rejected — and never checks `field.cropStand`. `engine/greenhouse-climate.ts#releaseGreenhouseBeneficials` (`:321`) only requires a climate seam and increments `beneficialReleases` (`:331`) with no cap (only the effect is capped at 0.5 in `greenhouseDiseaseFactor`, `:133`). The crop-aware helpers `engine/beneficials.ts#cropRelevantPestIds` (`:166`) and `#cropRelevantBeneficialSuppression` (`:177`) exist but are not consulted by this tool path. An agent can release any species into an empty or wrong-crop field and still bank the climate disease-suppression count.

**Fix:** in `tools/registry/greenhouse.ts#greenhouseToolEntries`, require `field.cropStand !== undefined`, reject an explicitly supplied invalid `beneficialId` with `VALIDATION_ERROR` (keep `lady_beetle` only when the argument is absent), and validate the species against `cropRelevantPestIds(cropId)` from `engine/beneficials.ts`. Cap `beneficialReleases` in `engine/greenhouse-climate.ts#releaseGreenhouseBeneficials` at `MAX_BENEFICIAL_RELEASES_PER_FIELD` and reject with `RECORD_CAP_EXCEEDED`.

- Positive regression: `action=beneficials` with a species targeting an active crop's pest posts `crop_protection` cash once, increments `beneficialReleases`, and lowers `greenhouseDiseaseFactor`; a second release past the cap is rejected.
- Negative regression: release on a bare field returns `NO_ACTIVE_CROP`; an explicitly invalid `beneficialId` returns `VALIDATION_ERROR` rather than defaulting; a species with no relevant guild for the crop returns `INCOMPATIBLE_BENEFICIAL` with no cash movement.

---

## GH-04 — Medium: scouting `stickyCount` is observation-only

`scoutGreenhouse` (`greenhouse-climate.ts:277`) produces a noisy `stickyCount` (`:297-300`), charges cash through `chargeGreenhouseEnergy` (`:301`) and has a 3-day cooldown (`:289`). But `stickyCount` is only written (`:83`,`:312`), bounded in invariants (`:869-870`) and displayed (`greenhouse.ts:88-89`,`:135`, `observe-views.ts` field view omits it). No production, settlement, disease or beneficial-release path consumes it. The advertised "real scouting/IPM action" is therefore half-wired: an observation is produced but never acts on the farm.

**Fix:** consume `climate.stickyCount` in `engine/greenhouse-climate.ts#greenhouseAlerts` (high-count threshold alert) and gate or recommend `releaseGreenhouseBeneficials` on it in `tools/registry/greenhouse.ts#greenhouseToolEntries`; publish it in `engine/observe-views.ts` field `greenhouse` view.

- Positive regression: a scouting count above threshold raises a `greenhouse:pest:${fieldId}` alert and the status tool surfaces a next-step enabling tool `manage_greenhouse action=beneficials`.
- Negative regression: scouting on a field with no seam returns `NOT_FOUND`; a repeat inside 3 days returns `PREREQUISITE` and posts no cash; a zero count never mints an alert.

---

## GH-05 — Medium: weather/degree-hour disease progression is observation-only; settlement reads stored humidity

`advanceGreenhouseNight` accumulates `degreeHours` from inside temperature (`greenhouse-climate.ts:253`), and `greenhouseDiseaseFactorForDay` (`:147`) blends live outside RH into an observation-only factor used solely by `manage_greenhouse status` (`greenhouse.ts:140`). Actual crop quality settlement calls `greenhouseDiseaseFactor(field.greenhouseClimate)` (`agronomy.ts:995-997`), which reads only stored `humidityPct`. `degreeHours` is consumed only by `scoutGreenhouse`'s noise (`:293-295`). A cold/heat night can therefore never worsen settlement disease pressure; only humidity does.

**Fix:** in `engine/agronomy.ts#createAgronomySystem`, pass a derived humidity/degree-hour penalty into `greenhouseDiseaseFactor` (or call `greenhouseDiseaseFactorForDay(seed, day, climate)`) so nightly weather and `degreeHours` reach `fieldPestQuality`; keep `greenhouseDiseaseFactor` as the published stored-curve helper.

- Positive regression: a cold night that raises `degreeHours` measurably lowers the greenhouse field's `pestQ`/quality and graded lot value the next harvest.
- Negative regression: a field with no climate seam returns factor 1 and unchanged quality; a humid-but-ventilated field with low degree-hours does not take the cold-night penalty.

---

## GH-06 — Medium: `buildObservation` and opportunities under-report the seam

`Observation` field.greenhouse exposes only `humidityPct`, `mode`, `setpointC` (`observe.ts:592-596`; `observe-views.ts:1412-1420`); it omits `targetHumidityPct`, `degreeHours`, `stickyCount`, `beneficialReleases` and any disease pressure. `greenhouseAlerts` are appended (`observe-views.ts:2153`) but only cover high humidity and overdue scouting. The `greenhouse` profit opportunity fires only when a climate seam already exists (`profit-opportunities.ts:413-416`, `:577-580`) — an agent holding a bare protected structure never sees `manage_greenhouse` advertised as the next enabling tool.

**Fix:** widen `Observation.greenhouse` and the field view with the persisted setpoints, `degreeHours`, `diseaseFactor` and the enabling tool; change the opportunity predicate in `engine/profit-opportunities.ts#visibleProfitOpportunities` so `greenhouse` also fires when `field.protectedStructure !== undefined` and no climate exists, naming `manage_greenhouse action=enable`.

- Positive regression: after building a structure, `buildObservation` lists the greenhouse opportunity with `tool: 'manage_greenhouse'` and the field row shows setpoint, current humidity, disease factor and next tool.
- Negative regression: a farm with no protected structure and no climate publishes no greenhouse opportunity/row; truncation keeps the highest-severity greenhouse alert.

---

## GH-07 — Medium: `repairStructureToolEntries` does not exist; repair description omits protected structures

The prompt's named symbol `tools/registry/machinery-repair.ts#repairStructureToolEntries` is absent. The real export is `repairToolEntries` (`machinery-repair.ts:29`) containing `repair_machine` and `repair_structure` (`:300`). `repair_structure` does operate on `state.structures` (`:310`), which includes protected structures (`protected-cultivation.ts:201`), restores condition and clears `stormDamagePct` only at condition 100 (`:361-365`), and posts repairs/cash once (`:370-387`) — so the mechanic works. But its description (`:305`) lists "barn, shed, bin, fence, water system" and never mentions greenhouse/high tunnel/nursery/cold frame, so the capability is not advertised to the agent.

**Fix:** export a `repairStructureToolEntries` alias (or rename the second entry's group) in `tools/registry/machinery-repair.ts`, and extend the `repair_structure` description to name protected-cultivation structures explicitly; keep one registry entry per name (`registry.ts:432-441` uniqueness guard).

- Positive regression: a storm-damaged greenhouse appears in `repair_structure` status and repair restores condition/resale; at 100 condition `stormDamagePct` becomes 0.
- Negative regression: a structure already at full condition with no storm damage returns `STRUCTURE_AT_FULL_CONDITION`; an unknown id returns `UNKNOWN_STRUCTURE`; no second ledger posting occurs.

---

## GH-08 — Medium: protected-structure ids are length-based and can collide after a sale

`buildProtectedStructure` mints `PROTECTED-${yearIndex}-${(protectedStructures.length + 1)}` (`protected-cultivation.ts:166`). Because `sell_structure` removes an entry but does not renumber, rebuilding after a sale can reuse an id, colliding with the sold asset's history/ledger memos. The repo otherwise uses canonical unique ids (`engine/core/ids#uniqueNoticeId`) and `assertMarketRhythmState` enforces id uniqueness for other seams (`invariants-extra.ts:885-887`), but no such check covers protected structures.

**Fix:** use a monotonic sequence or `uniqueNoticeId`-style canonical id from `engine/core/ids.ts` in `protected-cultivation.ts#buildProtectedStructure`; add a uniqueness assertion in `invariants-extra.ts` protected-structure validation (`:151-163`).

- Positive regression: build, sell, rebuild — all three structures have distinct ids and distinct ledger memos; invariants pass.
- Negative regression: a hand-forged duplicate protected-structure id throws in `assertStateInvariants` before the next tick.

---

## GH-09 — Medium: transplant establishment bonus banks even when the planting work order is only proposed

`plant_transplants` (`crop-animal-expansion.ts:667`) calls `createPlantingWorkOrder` (`:683`) and then `useTransplantBatch` (`:693`) regardless of whether the work order bound resources or was left `proposed`. `useTransplantBatch` (`transplants.ts:190`) consumes the batch and banks `transplantBonusPct` on the field (`:219-227`) with no check that a stand will actually be created. A proposed order that the scheduler never runs (`maybeActivateCropWorkOrder` semantics, `tool-domains.md`) still yields the bonus.

**Fix:** in `plant_transplants`, return the created order's `workOrderId/status` and either require `status === 'active'` before calling `useTransplantBatch`, or move the bonus application to `engine/crop-completion.ts#applyCropWorkOrderCompletion` on successful plant settlement.

- Positive regression: an activated transplant planting order creates a field stand and the bonus is applied exactly once at settlement.
- Negative regression: a proposed/unactivatable order leaves the batch intact and banks no bonus; an expired batch returns `TRANSPLANT_EXPIRED`.

---

## GH-10 — Low: `resaleValueAtCondition` / `auctionRealisedGrossCents` are not live callers for protected structures

Both helpers are machine-only: `resaleValueAtCondition(machine, condition)` (`machinery.ts:266`) takes a `MachineState`, and `auctionRealisedGrossCents` (`:1195`) is called from `machinery-auction.ts:180` and `quotes.ts:431`. `sell_structure` instead uses a local `structureSaleGrossCents` (`structures.ts:45`) times `auctionSettlement` (`:106`). Settlement is still condition-driven source truth, so the economic gate passes via an alternate path, but the prompt-named helpers are not wired to structures as documented.

**Fix:** either generalize `resaleValueAtCondition`/`auctionRealisedGrossCents` to accept a structure-like `{ resaleValueCents, fullResaleValueCents?, condition }` and call them from `structures.ts#structureSaleGrossCents`, or correct the design doc to name the structure-specific path.

- Positive regression: a storm-damaged greenhouse resells for less than a sound one, with cash/structures/other_income posting once.
- Negative regression: caller-supplied `priceCents`/`grossCents` are listed in `ignoredArgs` (`structures.ts:189`) and do not change proceeds.

---

## GH-11 — Low: `manage_greenhouse` fallback schema omits the `verb` alias and carries an unused `humidityPct` key

The handler accepts `stringArgAny(input, 'action', 'verb')` (`greenhouse.ts:45`), but the provider-visible fallback key set for `manage_greenhouse` is `action, beneficial, beneficialId, beneficial_id, fieldId, field_id, humidityPct, mode, setpointC, targetHumidityPct` (`input-schema-fallbacks.json`) with `additionalProperties: false` (`registry.ts:243-256`). A call using `verb` is rejected before the handler; `humidityPct` is advertised but never read (the handler reads `targetHumidityPct`, `:63`).

**Fix:** add `verb` to the `manage_greenhouse` entry in `input-schema-fallbacks.json` (or drop the alias in the handler) and remove `humidityPct` unless a read path is added; regenerate the exported schema.

- Positive regression: `verb='enable'` and `action='enable'` both reach `enableGreenhouseClimate`; `targetHumidityPct=85` accepted.
- Negative regression: an unknown key still returns `VALIDATION_ERROR`; out-of-range setpoint (`2 > x > 40`) and humidity (`30 > x > 95`) return `VALIDATION_ERROR` without mutation (`greenhouse-climate.ts:105-114`).

---

## GH-12 — Low: `engine/water.ts#waterSystemStatus` does not exist; greenhouse has no irrigation/lighting setpoint

No `engine/water.ts` file or `waterSystemStatus` symbol exists. Persisted water and supply status are exposed by `engine/water-rights.ts#fieldWaterBudgetView` (`:1185`), `#checkIrrigationFeasibility` (`:313`) and `#pipeBurstIrrigationGate` (`:698`), plus `engine/water-operations.ts#waterOpsFor` (`:81`). `setGreenhouseClimate` admits only mode/setpointC/targetHumidityPct (`greenhouse-climate.ts:93-99`); there is no greenhouse irrigation or lighting/energy setpoint. Generic field irrigation (`irrigate_field`) draws from persisted field water, but the greenhouse seam has no dedicated water path.

**Fix:** correct the design doc to name the actual helpers, and either add greenhouse irrigation/lighting setpoints wired to `fieldWaterBudgetView`/energy or document those two stage-4 expectations as out-of-scope proxies for this entity.

- Positive regression: an `irrigate_field` work order on a greenhouse field draws `mm` from persisted water and stays within the budget view; a burst pipe blocks it with `PIPE_BURST_ACTIVE`.
- Negative regression: a climate-less field cannot take a greenhouse setpoint; a failed supply is observable in the water status tool with an enabling repair tool.

---

## GH-13 — Low: `binEntryAllowed` is a personnel-safety gate, not a produce-storage gate

Stage 9 expects `binEntryAllowed` to gate produce sent to storage. In source, `engine/drying.ts#binEntryAllowed` (`:740`) checks oxygen %, crusted grain, safety harness and standby observer — a human entry-safety procedure. Greenhouse produce storage is gated by `engine/storage-logistics.ts#storageCapacityAvailable` (`:229`) and `storedQuantityInStructure` (`:239`) in the storage tools; grade/value are priced by `engine/market-sale-paths.ts#settledLotPriceCents` (`:108`) and `GRADE_DISCOUNTS` (`:22`).

**Fix:** document the distinction in the design docs; keep `binEntryAllowed` bound to the bin-entry tool and require `storageCapacityAvailable` + lot ownership for produce intake. No code change needed unless the prompt language is promoted into a tool contract.

- Positive regression: greenhouse produce beyond a bin's free capacity is refused with an actionable bin/structure enabling tool; graded lots price from `GRADE_DISCOUNTS`.
- Negative regression: `binEntryAllowed` with oxygen < 19.5 or no harness returns `allowed:false` with reasons; no produce quantity is credited on a failed gate.
