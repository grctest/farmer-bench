# Findings and fixes — hidden-pressure-threshold farmer

Severity order: Medium → Low. The lens itself passes: no hidden-draw leak, bounded noise, and a live threshold path.

Evidence labels: **source-verified** = direct file/symbol read plus live-caller chain on current source; **runtime-probed** = fixed-seed `--seed 1` probe executed this session (see `evidence/probe-log.md`); **committed-artifact** = design contract from committed `lat.md`/`README.md`/source definitions.

---

## H1 — Medium: economic payback enforcement is opt-in

**File/symbol:** `src/farmbench/tools/registry/wildlife.ts#install_wildlife_control:104-139` (forwarding at `:122`); `src/farmbench/engine/wildlife.ts#installWildlifeControl:570-662` (guard at `:607-609`)

**Live-caller chain:** `invokeTool → install_wildlife_control.invoke:117` → `installWildlifeControl(..., {requireEconomicPayback: input['enforcePayback']===true})` → `wildlifeTreatmentDecision:601` → `postLedgerEntry:619`. Default caller never enables the guard.

**Evidence:** runtime-probed: default `OK` with `netBenefitCentsPerAcre:-5200`, `economicPaybackAdvisoryOnly:true`; `enforcePayback=true` → `BELOW_ECONOMIC_THRESHOLD`.

**Impact:** A below-threshold control is purchased and charged unless the agent knows to pass the opt-in flag.

**Fix:** Default `requireEconomicPayback` to true in the public tool (with an explicit `advisoryOnly:true` override for research), and add a seed-1 regression asserting no cash/ledger change below threshold.

---

## H2 — Medium: no pre-treatment recommendation from noisy sightings

**File/symbol:** `src/farmbench/tools/registry/wildlife.ts#get_wildlife_status:143-199`; `src/farmbench/engine/wildlife.ts#wildlifeTreatmentDecision:301-349`

**Live-caller chain:** `invokeTool → get_wildlife_status.invoke:150` → `observedWildlifePressureStatus:158`; economics are emitted only inside `controls.map:172-195`, so with `controls:[]` no candidate is scored.

**Evidence:** source-verified; runtime probe observed status with no recommendation field.

**Impact:** An agent must guess which control is economically justified; the threshold authority is computed but not surfaced for the decision.

**Fix:** When `observedPressure !== null && controls.length===0`, evaluate `wildlifeTreatmentDecision` for each `WILDLIFE_CONTROLS` entry using the fresh observation values and publish `recommendations:[{controlId,treat,economicThreshold,netBenefitCentsPerAcre}]`.

---

## H3 — Low: reachability friction and stale shipped probes

**File/symbol:** `src/farmbench/tools/registry/wildlife.ts#scout_wildlife:31` (phase `M/A/E`); `src/farmbench/runner/dispatcher.ts#invokeToolCore:1000-1013` (reflection phase gate)

**Live-caller chain:** `invokeToolCore → phase gate → PHASE_NOT_ALLOWED` for scouting in reflection; crop setup requires `configure_machine` before `plant_field`. The prior folder's `probes/*.ts` used a too-shallow import prefix.

**Evidence:** source-verified; stale probe files removed in this re-audit.

**Impact:** A text-only agent can hit phase/enabling-tool rejections before reaching the wildlife loop.

**Fix:** Publish the enabling sequence (configure_machine → plant_field → scout_wildlife outside reflection) in tool descriptions/observation; keep probe evidence inline and current.

---

## Now-fixed / verified-passing (not open findings)

- **Stale F1 (threshold advisory-only) — fixed with residual H1:** the tool now forwards `enforcePayback` (`wildlife.ts:117-123`) and the engine enforces it (`:607-609`); runtime-probed both outcomes.
- **Stale leak/noise/determinism concerns — pass:** `wildlifePressure` engine-private, noise bounded, `RNG_STREAMS.wildlife` isolated.
- **Stale broken probe imports — removed:** old `probes/` deleted; evidence re-recorded in `evidence/probe-log.md`.

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| H1 | Medium | Economic payback enforcement opt-in; default buys negative-payback control |
| H2 | Medium | No pre-treatment recommendation from noisy sightings |
| H3 | Low | Phase/enabling reachability friction; stale probes removed |
