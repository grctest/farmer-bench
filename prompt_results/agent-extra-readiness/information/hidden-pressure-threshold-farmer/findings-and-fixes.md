# Findings and fixes — hidden-pressure-threshold farmer

Severity order: High → Medium → Low. Every finding cites a file/symbol pair with a live-caller chain or a seed-1 probe I actually ran (commands in [README.md](README.md)).

---

## F1 — High: economic threshold is advisory-only in the public control-install tool

**File/symbol:** `src/farmbench/engine/wildlife.ts#installWildlifeControl:607-609` (`if (options.requireEconomicPayback === true && !decision.treat) return BELOW_ECONOMIC_THRESHOLD`) and `:658` (`economicPaybackAdvisoryOnly: options.requireEconomicPayback !== true`). Public entry `src/farmbench/tools/registry/wildlife.ts#install_wildlife_control:117-122` calls the engine with no options.

**Live-caller chain:** `dispatcher.invokeToolCore:1218` → `install_wildlife_control.invoke:117` → `installWildlifeControl:570` → `wildlifeTreatmentDecision:601` → `economicThresholdPressure` (`pests.ts:642`) → `postLedgerEntry:619`. The `requireEconomicPayback` branch is never enabled by this caller.

**Probe (seed 1 dispatcher):** `install_wildlife_control({controlId:'deer_fence'})` → `OK`, `netBenefitCentsPerAcre:-5200`, `economicPayback:false`, `economicPaybackAdvisoryOnly:true`, cash `-208,000`, control `WC-001`.

**Impact:** the lens's central promise — economic thresholds drive real treatments — fails: a control with negative expected payback is purchased and charged. `get_wildlife_status` also reports the economics only after purchase.

**Fix:** pass `requireEconomicPayback:true` from `install_wildlife_control.invoke` (or add an explicit `requirePayback` arg defaulting true and an override for research runs), and add a seed-1 regression that a below-threshold control returns `BELOW_ECONOMIC_THRESHOLD` with no cash/ledger change.

---

## F2 — Medium: `get_wildlife_status` gives no pre-treatment recommendation

**File/symbol:** `src/farmbench/tools/registry/wildlife.ts#get_wildlife_status:142-199`; economic fields are emitted only inside the `controls.map` at `:171-193`. `scout_wildlife:28-100` returns only noisy `values`.

**Live-caller chain:** `invokeTool` → `get_wildlife_status.invoke` → `observedWildlifePressureStatus` (`wildlife.ts:505`) → per-control `wildlifeTreatmentDecision:178`; no candidate-control scan exists on the read path.

**Probe:** after scouting, status returned `observedPressure`, `lastObservation`, `controls:[]` — no recommended control or threshold until one was installed.

**Impact:** an agent must guess which control is economically justified; the threshold helper is computed inside the engine but not surfaced for a decision.

**Fix:** when `observedPressure` is non-null and `controls` is empty, evaluate `wildlifeTreatmentDecision` for each `WILDLIFE_CONTROLS` entry using `targetObservedPressure` and publish `recommendations:[{controlId,treat,economicThreshold,netBenefitCentsPerAcre}]`; add a seed-1 probe asserting a recommendation appears from noisy sightings alone.

---

## F3 — Low: dispatcher reachability friction and broken shipped probe

**File/symbol:** `tools/registry/wildlife.ts#install_wildlife_control` has `phase:'M/A/E'` (`:107`); `scout_wildlife` is rejected in reflection (`dispatcher.ts#invokeToolCore:1000-1013` → `PHASE_NOT_ALLOWED`). `plant_field` in my probe returned `NO_CAPABLE_EQUIPMENT` (enabling tool `configure_machine`). The pre-existing `.../hidden-pressure-threshold-farmer/probes/probe-main.ts:6-18` imports `../../../../src/...`, which resolves one directory too shallow.

**Live-caller chain:** `invokeToolCore:971` → phase gate `:1000` → `scout_wildlife` not invoked in reflection; `plant_field` → `configure_machine` enabling tool.

**Probe:** `out-wild.json` recorded both rejections; nonzero pressure/noise was therefore engine-probed, not season-probed.

**Fix:** publish the enabling sequence (`configure_machine` → `plant_field` → `scout_wildlife` outside reflection) in the tool descriptions/observation, and repair the probe import prefix to `../../../../../src/...`.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | High | `install_wildlife_control` never enables `requireEconomicPayback`; negative-payback control charges cash |
| F2 | Medium | `get_wildlife_status` has no pre-treatment recommendation from noisy sightings |
| F3 | Low | Reflection/equipment gates blocked crop setup; shipped probe imports are broken |
