# Verification - vertebrate-pest farmer

## Fixed setup

No runtime was executed. Every claim is **source-verified**; none is **runtime-probed**. Any future run must record seed (e.g. 1), ruleset, opening scenario ("standard diversified farm") and 365-day horizon; no profitability claim is made here.

## What was verified (source-verified)

- `wildlifeToolEntries` registers `scout_wildlife`, `install_wildlife_control` and `get_wildlife_status` exactly once (`src/farmbench/tools/registry/wildlife.ts:27-267`), with field/control aliases read by the handlers.
- Profiles, controls, ids and the isolated `wildlife` stream (`src/farmbench/engine/wildlife.ts:34-137`; `src/farmbench/core/rng.ts#RNG_STREAMS`).
- `wildlifePressure` seasonal/vulnerability gating and bounded noisy `wildlifeObservation` (`wildlife.ts:204-272`, `:488-504`).
- Scouting fee, seam creation and bounded observation records (`src/farmbench/tools/registry/wildlife.ts:37-108`; `wildlife.ts:779-833`).
- Installation cash posting, active-only pruning, duplicate guard, cap, unique ids (`wildlife.ts:669-777`).
- Efficacy decay and non-stacking suppression (`wildlife.ts:274-296`, `:412-432`).
- Damage reaches crop quality and harvest through `agronomy.ts:1693` and `fieldPestQuality` (`agronomy.ts:1035-1036`).
- Alerts and Night complaints with neighbour standing (`wildlife.ts:835-885`; `src/farmbench/engine/community.ts:1314-1360`, `:1510`; `src/farmbench/engine/finance/lifecycle-night.ts:24`).

## What was not verified

- Any runtime behaviour (no probe authorized).
- Whether a protected field actually out-earns an unprotected one on any seed.
- Whether the hidden-pressure activation is intended design or a bug; the source comments describe it as intentional, the tool descriptions are inconsistent.

## Queries used

- grep `wildlifeFieldFactor|wildlifeAlerts|wildlifeCropDamageComplaint|recordNeighbourComplaint|applyCommunityComplaintEvents|crop_damage` in `src/farmbench/engine`.
- grep `wildlife` in `src/farmbench/engine/observe.ts`, `observe-alerts.ts`, `observe-views.ts`, `agronomy.ts`.
- Reads of `engine/wildlife.ts`, `tools/registry/wildlife.ts`, `engine/community.ts` (complaint paths), `engine/agronomy-field-weather.ts`.
- JSON surface: `src/farmbench/tools/input-schema-fallbacks.json` entries for the three tools.

## Evidence summary

- Source-verified: all stage mechanics and all six findings.
- Committed-artifact: `lat.md/precision-agronomy.md#Vertebrate pests` and `#Seeded pressure`.
- Runtime-probed: none.
- Historical: M-62-1 from the prior audit, re-confirmed at current symbols.
