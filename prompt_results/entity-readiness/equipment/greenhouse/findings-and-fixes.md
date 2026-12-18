# Findings and fixes — The greenhouse manager (`greenhouse`)

Ranked Critical / High / Medium / Low. Every finding names the exact source authority to change and a paired positive/negative regression scenario. All findings below are **source-verified** in the current tree; no runtime probe was performed.

| ID | Severity | Status | Title |
|---|---|---|---|
| GH-HEAT-FROST-DECOUPLE | High | Open (new, source-verified) | A failed heater cannot freeze a crop: the crop-kill gate ignores the climate seam |
| GH2-DISEASE-TERM | Medium | Open (re-verified; historical G2-02) | Three divergent disease factors: observation, status and settlement disagree |
| GH-FAULT-ENERGY | Medium | Open (new, source-verified) | A faulted controller keeps billing full mode energy |
| GH-GREENHOUSE-LABOUR | Medium | Open (new, source-verified) | Scouting and beneficial releases are cash-only; no owner-hour/work-order binding |
| GH-TRANSPLANT-HINT | Low | Open (new, source-verified) | Transplant failure codes name enabling tools that cannot satisfy their prerequisites |
| GH-OBS-FAULT | Low | Open (new, source-verified) | Field `greenhouse` observation omits `fault`; fault alert has no machine code |

---

## GH-HEAT-FROST-DECOUPLE — High

**Claim.** `advanceGreenhouseNight` computes an internal climate temperature (`inside`) and a heater fault, but the crop frost-kill gate reads only the protected structure's flat frost buffer. A greenhouse with a failed heater on a cold night still gets the full 4°C buffer, so the advertised "freeze a crop when heat fails" exposure cannot occur.

**Evidence (source-verified).** `src/farmbench/engine/greenhouse-climate.ts#advanceGreenhouseNight` lines 468-476 compute `inside = faulted ? outside + 3 : ...`; `inside` is used only for `degreeHours` (line 509). `src/farmbench/engine/agronomy.ts#createAgronomySystem` lines 1873-1876 and 2136-2140 pass `protectedBufferC: frostBufferC(field) + guarded...` to `evaluateCropKillGates`; `src/farmbench/engine/protected-cultivation.ts#frostBufferC` reads `field.protectedStructure.kind` only. No seams/fault input reaches `src/farmbench/engine/crop-kill-gates.ts#evaluateCropKillGates`.

**Exact fix.** Add `export function greenhouseClimateProtectionPenaltyC(field: FieldState): number` to `src/farmbench/engine/greenhouse-climate.ts`: return 0 when `field.greenhouseClimate === undefined` or no heater fault; return a bounded positive °C reduction when `climate.fault?.kind === 'heater'` (and optionally `sensor`) and the stored `inside`/`setpointC` cannot be held. Subtract this from `protectedBufferC` at both `agronomy.ts#createAgronomySystem` call sites (lines 1875, 2139) and at `src/farmbench/engine/water-operations.ts#frostHarvestGateForField` line 828, and publish it in the greenhouse status/observation so the agent sees the lost protection. Keep the default (no seam / healthy) at exactly the current buffer so standard hashes are unchanged.

**Regression scenarios.**
- Positive: on a cold night with an active heater fault, a greenhouse crop's effective protected buffer is below the intact 4°C and the kill verdict can classify a freeze; field observation discloses the reduced buffer.
- Negative: with no fault (or no climate seam) the buffer equals `FROST_BUFFER_C[kind]` exactly and an otherwise identical night leaves the kill verdict unchanged.

---

## GH2-DISEASE-TERM — Medium

**Claim.** The same "disease pressure" is computed three ways. The status and field observation display values that do not equal the factor applied at settlement, so an agent managing humidity/ventilation cannot predict the quality haircut.

**Evidence (source-verified).** `src/farmbench/engine/observe-views.ts#buildFieldObservation` line 3708 publishes `greenhouseDiseaseFactor({humidityPct, beneficialReleases})` (stored humidity only). `src/farmbench/tools/registry/greenhouse.ts#status` line 238 publishes `greenhouseDiseaseFactorForDay(seed, day, climate)` (outside-RH blend). `src/farmbench/engine/agronomy.ts#createAgronomySystem` line 1745 settles with `greenhouseSettlementDiseaseFactor(seed, day, climate)` (blend + heat-mode degree-hour/cold-night term ×0.25). `src/farmbench/engine/transplants.ts#advanceTransplantNight` line 534 uses the middle helper. Prompt note G2-02 records the degree-hour divergence; this audit re-verifies it in current source and finds the additional bare-helper drift.

**Exact fix.** Make `greenhouseSettlementDiseaseFactor` the single published authority: call it from `observe-views.ts#buildFieldObservation` (passing the stored climate which already carries `setpointC` and `degreeHours`) and from `greenhouse.ts#status`; keep `greenhouseDiseaseFactor`/`ForDay` as documented advisory components only, with a distinct `basis` label. Optionally publish `settlementDiseaseFactor` alongside `diseaseFactor` in both views so the agent can compare. The status `diseaseFactor` must equal the number settlement uses on that clock.

**Regression scenarios.**
- Positive: for a fixed seed/field/climate on a cold heat night, status `diseaseFactor` equals the factor applied by `agronomy.ts` for the same day, including the degree-hour term.
- Negative: a stable, vented, low-humidity climate returns the same factor in observation, status and settlement (1.0 plus beneficial effect), with no phantom cold-night penalty.

---

## GH-FAULT-ENERGY — Medium

**Claim.** When a controller is faulted, `advanceGreenhouseNight` still charges the full selected mode's nightly energy even though the climate is off-target. The heater fault delivers `outside + 3` but bills 2,400c × weather factor/night for seven nights.

**Evidence (source-verified).** `src/farmbench/engine/greenhouse-climate.ts#advanceGreenhouseNight` lines 490-499 call `chargeGreenhouseEnergyOrNotice(..., CLIMATE_ENERGY_CENTS[climate.mode] * greenhouseEnergyFactorForDay(seed, day, climate), ...)` without consulting `fault`, while lines 467-476 force the off-target `inside`. `setGreenhouseClimate` refuses the faulted mode but the previous `climate.mode` stays set.

**Exact fix.** In `advanceGreenhouseNight`, derive `const chargeMode = fault !== undefined && (fault.kind === 'sensor' || faultedMode === climate.mode) ? 'closed' : climate.mode;` and use `CLIMATE_ENERGY_CENTS[chargeMode]` for the energy bill; surface the suppressed/wasted charge in the fault notice and status. Do not change the healthy-mode charge (preserves standard hashes).

**Regression scenarios.**
- Positive: a heater-faulted field on `mode:'heat'` is billed at the `closed` rate (or a published derated rate) and the status shows the fault and the reduced charge.
- Negative: an unfaulted `mode:'heat'` field on a cold night is still billed `2,400 × greenhouseEnergyFactorForDay` exactly as published.

---

## GH-GREENHOUSE-LABOUR — Medium

**Claim.** Stage 5 expects scouting and beneficial releases to bind work orders or owner hours and be idempotent. They are idempotent (`beneficialReleasedToday`, 3-day scout cooldown, cap), but they are direct cash-only mutations with no owner-hour or work-order binding, so labour is not a throughput governor for the greenhouse.

**Evidence (source-verified).** `src/farmbench/engine/greenhouse-climate.ts#scoutGreenhouse` books `GREENHOUSE_SCOUT_COST_CENTS` via `chargeGreenhouseEnergy` (`utilities`/`cash`) and stamps `lastScout*`; no `workOrders` or `labour` write. `src/farmbench/engine/beneficials.ts#releaseBeneficials` books `crop_protection`/`cash` and optionally decrements a lot; no hours/order. Neither consumes the shared owner-hour cap used by `PERENNIAL_OWNER_HOURS` in other domains.

**Exact fix.** Add published `GREENHOUSE_SCOUT_OWNER_HOURS`/`GREENHOUSE_RELEASE_OWNER_HOURS` constants in `greenhouse-climate.ts` and charge them through the shared daily owner-hour authority (or route both actions through `start_work_order`/`activate_work_order` with an actionable queue code). Publish the hours in `manage_greenhouse status` and refuse with a named code when hours are exhausted. Keep the cash charge unchanged for owner-only farms that still have hours.

**Regression scenarios.**
- Positive: scouting a greenhouse on a day with insufficient owner hours returns a specific refusal (or queues an activatable work order) and does not stamp the sticky count.
- Negative: scouting with available hours charges exactly the published hours and the 1,000c cash cost once, and a second scout inside 3 days is still refused.

---

## GH-TRANSPLANT-HINT — Low

**Claim.** Two greenhouse transplant failure codes name enabling tools that cannot satisfy the stated prerequisite, creating a dead-end recovery step.

**Evidence (source-verified).** `src/farmbench/engine/transplants.ts#raiseTransplants` line 243 returns `enablingTool: 'manage_greenhouse action=enable'` for `TRANSPLANT_REQUIRES_NURSERY`, but `src/farmbench/engine/greenhouse-climate.ts#enableGreenhouseClimate` line 112 returns `PREREQUISITE` when `field.protectedStructure === undefined`. `transplants.ts#useTransplantBatch` line 457 returns `enablingTool: 'manage_greenhouse action=climate'` for `TRANSPLANT_NOT_READY`, which cannot advance the time-based readiness window.

**Exact fix.** In `raiseTransplants`, pick the hint from field state: `build_protected_structure` when `field.protectedStructure === undefined`; `manage_greenhouse action=enable` when a structure exists but no seam. In `useTransplantBatch#TRANSPLANT_NOT_READY`, name waiting (no tool) or `raise_transplants` for an expired batch, not `manage_greenhouse action=climate`. Align `src/farmbench/engine/profit-opportunities.ts` greenhouse opportunity hints if they repeat the same chain.

**Regression scenarios.**
- Positive: on a bare field, `raise_transplants` returns `TRANSPLANT_REQUIRES_NURSERY` with `enablingTool: build_protected_structure`, and following that hint makes the next retry succeed.
- Negative: on a field with a nursery but no seam, the hint is `manage_greenhouse action=enable` and enabling then retrying succeeds.

---

## GH-OBS-FAULT — Low

**Claim.** `buildObservation`'s field-level `greenhouse` block does not expose `fault`, and `greenhouseAlerts` fault alerts carry no machine-readable code, even though status does.

**Evidence (source-verified).** `src/farmbench/engine/observe.ts#PestObservationView.greenhouse` line 1355 has no `fault` field; `src/farmbench/engine/observe-views.ts#buildFieldObservation` lines 3699-3717 omit it. `src/farmbench/engine/greenhouse-climate.ts#greenhouseAlerts` line 733 emits `id`, `message`, `severity`, `enablingTool` but no `code`.

**Exact fix.** Add optional `fault?: {kind, untilDay}` and `faultCode?: string` to `PestObservationView.greenhouse` and populate from `field.greenhouseClimate.fault` in `buildFieldObservation`; add `code: 'GREENHOUSE_CONTROLLER_FAULT'` to the fault alert and register it in `tool-codes.ts`. Keep the redaction/observability treatment identical to the rest of the block.

**Regression scenarios.**
- Positive: with an active heater fault, the field observation's `greenhouse` block reports the fault kind and code and the alert carries `GREENHOUSE_CONTROLLER_FAULT`.
- Negative: a healthy seam publishes no fault field and no fault alert.

---

## Resolved since prior audit (do not re-report as open)

The prompt's post-remediation notes are confirmed in current source; they are historical leads only and are **not** counted above:

- **COMMON-06** — `recommendationId` is admitted by `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` via `DEALER_HANDLER_ARG_KEYS.buy_machine` (snake alias normalized). Resolved.
- **COMMON-08** — `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine` is provider-visible and returns `NO_COVERED_STORAGE`/`SHED_FAILED` (registered in `tool-codes.ts`) with one 8,500c ledger line (`MACHINE_LAY_UP_COST_CENTS`). Resolved.
- **Invariants timing** — `src/farmbench/runner/dispatcher.ts#1620` calls `assertStateInvariants` on post-invoke state; also tick/effects/scheduler/persistence. Resolved.
- **F-EQ-02** — `src/farmbench/engine/machinery-system.ts#applyMachineOdometer` runs unconditionally in `createMachinerySystem`. Resolved.
- **Dormant disease/IPM and disposal seams** — `advanceGreenhouseNight` has the live `runNightDomainPasses` caller (`labor-system.ts#544`), and `disableGreenhouseClimate` → `clearProtectedStructureSeams` clears the seam. Resolved (the *quality* of those seams is still subject to the open findings above).
- **GH-01** (prior pack) — disposal clears cover, climate and NAV asset together via `clearProtectedStructureSeams`; source-verified resolved.

Back to the [pack index](README.md).
