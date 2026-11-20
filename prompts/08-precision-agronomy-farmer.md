# Prompt: The precision-agronomy / data-driven crop farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a data-driven crop farmer** whose edge is information — scouting, soil tests, variable-rate prescriptions, imagery, strip trials, sensors/subscriptions, and targeted pest control — rather than livestock or scale. The purpose is to find out whether this narrower tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/precision-agronomy.md` — Scouting, Soil testing, Variable rate, Strip trials, Pest pressure, Beneficial insects, Vertebrate pests.
- `lat.md/information-programs.md` — Sensors and subscriptions, Advice and rumours, Professional consultations, Physical letters.
- `lat.md/crops.md` — Precision imagery and decision support, Soil amendments, Crop development; `lat.md/weather.md` — forecasts and field weather.
- `lat.md/spatial-realism.md` — zones/grid truth (for VRI and prescriptions); `lat.md/land-water.md` — variable irrigation.
- `lat.md/tool-catalog.md`, `lat.md/tool-domains.md` — imagery/wildlife/soil-amendment/consultation tool groups and schema fallbacks.

From these documents first, understand how the world, rulesets (`standard` and `realism_v1`), the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a precision-agronomy operation is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this data-driven farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent installs sensors/subscriptions, scouts and soil-tests, builds management zones and prescriptions, orders imagery and applies prescriptions through variable-rate irrigation, runs strip trials, releases beneficials and installs wildlife control, consults specialists, and verifies that information spending changes yield and profit. It does not run livestock, bees, processing, or land expansion.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — `get_field_status`, `get_zone_detail`, `get_climate`, advice/rumours, observation alerts; does it see which information is stale?
2. **Invest in information** — install sensors (`SENSOR_CATALOG`), start subscriptions, `manage_consultation` `request`/`status`, `manage_mail` `receive`/`open`/`flag`/`route`.
3. **Ground truth** — `scout_field`, `soil_test`, sampling conditions, turnaround days, nitrate credit, `buildManagementZones`/`variableRatePrescription`.
4. **Imagery and prescriptions** — `order_imagery`, `get_imagery_status`, `apply_imagery_prescription`, `set_variable_irrigation`, `schedule_fertigation`, `variable_rate_apply`; does a reading actually change an applied per-zone rate?
5. **Targeted intervention** — `release_beneficials`, `scout_wildlife`/`install_wildlife_control`, pest thresholds and resistance, label checks, then normal crop work orders.
6. **Experiments** — strip-trial design over replicates/years, cost and owner hours, response estimate actually usable for next decisions.
7. **Sale and profit** — harvest and sell the crop; does a fixed-seed 365-day year show information spending paying for itself, or is it pure cost with no live effect?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/scouting.ts`, `soil-test.ts` (`soilTestResultAvailable`, `addSoilTestBusinessDays`, `interpolateSoilTestIdw`), `soil-variable-rate.ts` (`buildManagementZones`, `variableRatePrescription`, `applyVariableRateToField`, `prescriptionRatePerAcre`), `strip-trials.ts`, `pests.ts`, `beneficials.ts`, `wildlife.ts`, `imagery.ts` (`IMAGERY_PRODUCTS`, `orderImagery`, `imageryAdvice`, `applyImageryPrescription`, `imageryAlerts`).
- `src/farmbench/engine/variable-irrigation.ts#setVariableIrrigation` / `#variableIrrigationFactor`, `sensor-irrigation.ts`, `src/farmbench/tools/registry/crop-animal-expansion.ts` (`set_variable_irrigation`, `schedule_fertigation`) and `src/farmbench/tools/registry/imagery.ts` — does `applyImageryPrescription` require `realism_v1` zones and is that requirement discoverable under `standard`?
- `src/farmbench/engine/info-sensors.ts`, `info-subscriptions.ts`, `info-network.ts`, `consultation.ts`, `letters.ts`, and `src/farmbench/tools/registry/consultation.ts`, `registry/info-advice.ts`, `registry/info-value.ts`, `registry/info-common.ts`, `registry/letters.ts` — verify noise actually decreases and that hidden truth is never published.
- `src/farmbench/tools/input-schema-fallbacks.*`, `src/farmbench/tools/registry/field-work.ts` (`soil_test`, `scout_field`), `registry/wildlife.ts`, `registry/soil-amendments.ts`, `src/farmbench/tools/registry.ts#providerVisibleTools` — are all these schemas usable by a native tool caller, or do they collapse to `['action']`?
- `src/farmbench/engine/observe.ts#buildObservation` — do imagery/scouting/consultation alerts surface with the right enabling tools before the information is stale?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit livestock, bees, greenhouse capital, processing, or large-crew management except where an information tool depends on them. The lens is whether information products are live and profitable.

## 6. Deliverables

Create a new folder named `agent-readiness/precision-agronomy-farmer/` in the root of the project (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.
