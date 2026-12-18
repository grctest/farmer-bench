# Stage 2 — Mode changes

Question: do opt-in and mode changes mutate state and charge `CLIMATE_ENERGY_CENTS` on the
shared Night pass, including owner-only farms?

## What works

- **source-verified** `enableGreenhouseClimate` (`greenhouse-climate.ts:105-134`) requires
  the field's `protectedStructure` and installs the seam with mode `closed`, setpoint 18 °C,
  target humidity 70%, zero degree-hours and a scout stamp.
- **source-verified** `setGreenhouseClimate` (`greenhouse-climate.ts:161-206`) validates mode
  against the closed set `vent|heat|closed` (`:170-172`), setpoint 2–40 °C (`:186-188`) and
  target humidity 30–95% (`:189-195`), and refuses a sensor fault or a change to the
  faulted component's mode (`:173-185`). A forged mode string is refused.
- **source-verified** `advanceGreenhouseNight` (`greenhouse-climate.ts:426-536`) charges
  `CLIMATE_ENERGY_CENTS[mode] × greenhouseEnergyFactorForDay(...)` through
  `chargeGreenhouseEnergyOrNotice` (`:327-366`, call at `:490-499`) and posts
  utilities/cash (`:300-320`).
- **source-verified** the Night pass runs from `runNightDomainPasses`
  (`src/farmbench/engine/labor-system.ts:519-559`, greenhouse at `:544`) and is called for
  owner-only farms as well (`labor-system.ts:623-644`) on the night phase
  (`:1173-1181`). `lat.md/machinery-labor.md#Labor` documents that every nightly domain
  pass runs on both hired-crew and owner-only farms.

## Gaps

- **source-verified (High) protected-structure energy is charged twice for a climate-managed
  field.** The scheduler runs before labor (`src/farmbench/engine/systems.ts:131-149`), and
  on Night it calls `runNightAutomations` (`src/farmbench/engine/scheduler/index.ts:2307-2314`),
  which ends with `advanceProtectedNight` when any protected structure exists
  (`src/farmbench/engine/automation.ts:846-856`). `advanceProtectedNight` sums
  `PROTECTED_STRUCTURES[kind].energyCentsPerNight` over *all* structures
  (`src/farmbench/engine/protected-cultivation.ts:293-319`) and posts one
  `Protected-structure energy` memo. `advanceGreenhouseNight` then charges the mode energy
  for the same field, and its per-structure loop is skipped because that aggregate memo
  exists (`greenhouse-climate.ts:490-499`, `:517-534`). A one-acre greenhouse on vent pays
  900 + 400×factor; on heat 900 + 2,400×factor. When cash cannot cover the aggregate, the
  base charge is skipped and the climate charge runs on its own (with an unpaid notice only
  if cash is also below the mode bill), so a cash-poor house can pay *less* than a cash-rich
  one.
- **source-verified (High) the `manage_greenhouse` provider surface drops the field id and
  the climate knobs.** The tool declares no `inputSchema`
  (`src/farmbench/tools/registry/greenhouse.ts:40-285`), so its properties are
  `COMMON_TOOL_ARG_KEYS` filtered by `mutationToolArgKeys` against words in the description
  (`src/farmbench/tools/registry.ts:281-287`, `:392-413`, `:435-465`;
  `src/farmbench/tools/input-schema-fallbacks.ts:1401-1420`). The description
  (`greenhouse.ts:48-49`) never says "field", "setpoint" or "humidity", so `field_id`,
  `setpointC` and `targetHumidityPct` are absent from the provider schema even though the
  handler reads all three (`greenhouse.ts:90-96`) and dispatch validation accepts all three
  (they are in the generated `all` key set read by `VALIDATION_ARG_KEYS`,
  `registry.ts:638-653`). The text cheat-sheet also lists only
  `beneficialId` for this tool (`src/farmbench/providers/prompt.ts:185`). Result: an agent on
  the native schema cannot say which field to manage, and `action=climate` always resets the
  setpoint to 18 °C and target to 70% (`greenhouse.ts:95-96`) even when the house was tuned
  differently.
- Mode changes themselves are free and unlimited per phase (`data.costCents` is 0,
  `greenhouse.ts:104-110`); only the Night bill prices the choice. This is a design note, not
  a defect, but it means the energy charge is the *only* feedback on the decision.

## Fix

- One energy authority: either move protected-structure energy entirely into
  `advanceGreenhouseNight`, or make `advanceProtectedNight`
  (`protected-cultivation.ts:293-319`) skip structures whose field carries
  `greenhouseClimate` (it needs the `FarmState`, which it already receives). Publish the
  combined nightly cost. Do not decide "already charged" by memo substring in two modules
  (`automation.ts:846-856` uses `includes`; `greenhouse-climate.ts:517-523` uses `===`).
- Give `manage_greenhouse` an explicit `inputSchema` with `fieldId`, `action` (enum),
  `mode` (enum), optional `setpointC`, optional `targetHumidityPct`, `beneficialId` and
  `lotId`; or at minimum add those words to the description. Make the setpoint/target
  arguments optional in the handler so an omitted value preserves the current setting
  (`greenhouse.ts:95-96`).
