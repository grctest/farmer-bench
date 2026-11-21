# Stage 3 — Controls (profiles, coverage, argument expressibility)

## Intended behavior

`lat.md/precision-agronomy#Vertebrate pests` names `WILDLIFE_CONTROLS` with exclusion, netting, repellent and rodent profiles, and says `install_wildlife_control` charges the ledger and stores a capped control whose efficacy decays. The persona's edge is choosing the matched control per species before damage peaks. `src/farmbench/engine/wildlife.ts:83-123` publishes the profiles; `src/farmbench/tools/registry/wildlife.ts:96-132` exposes installation.

## What works now

- Four controls are published with cost, efficacy, persistence and habituation (`src/farmbench/engine/wildlife.ts:83-120`): `deer_fence` (5,200 cents/ac, 0.78, 365 d, no habituation), `bird_netting` (3,400/ac, 0.70, 120 d, 0.0005/d, targets crow+goose), `repellent` (900/ac, 0.38, 30 d, 0.009/d, targets deer+rabbit+goose), `rodent_control` (1,400/ac, 0.62, 60 d, 0.002/d, targets vole). Together they cover all five species.
- `isWildlifeControlId` validates ids (`src/farmbench/engine/wildlife.ts:143-145`); an unknown id returns `UNKNOWN_PRODUCT` before any spend (`src/farmbench/tools/registry/wildlife.ts:109-111`).
- **Argument expressibility is complete.** The fallback JSON for `install_wildlife_control` includes `controlId`, `control_id`, `fieldId`, `field_id` (verified in `src/farmbench/tools/input-schema-fallbacks.json`), and `scout_wildlife` includes `fieldId` plus `noiseMultiplier`; `get_wildlife_status` inherits `fieldId` from `COMMON_TOOL_ARG_KEYS` (`src/farmbench/tools/input-schema-fallbacks.ts:24`). `TOOL_ARG_ALIASES`/`normalizeToolArgKeys` normalize snake_case (`src/farmbench/tools/registry.ts:254`).
- Only one control id is installed per call; the tool returns the matched `targets` in its result data (`src/farmbench/tools/registry/wildlife.ts:126`). There is no separate `species` argument — species selection happens implicitly by choosing a profile's `targetIds`. Seed-1 probes installed all four ids successfully on corn.

## What is broken or missing now

- **WF-05 (Medium, coverage interaction):** `wildlifeFieldFactor` computes `bestSuppression = 1` for any vulnerable species with no matching installed control (`src/farmbench/engine/wildlife.ts:257-271`), so that species contributes **full** damage. Installing only `deer_fence` on corn reduces deer damage but leaves goose, vole and rabbit unsuppressed; a control that targets no present species provides zero benefit while still activating the damage model. This is a calibration/design trap for a naive agent, not a crash.
- **WF-02 (High, replacement):** profiles for `repellent` (30 d), `rodent_control` (60 d) and `bird_netting` (120 d) expire well inside a 365-day season, but the control array is never pruned, so a full 4-control set cannot be topped up (see [stage-5-efficacy.md](stage-5-efficacy.md)).
- No tool exposes the static profiles themselves (`WILDLIFE_PROFILES`/`WILDLIFE_CONTROLS`); an agent must know ids from tool descriptions or discover them by trial. Minor discoverability gap, shared with WF-07.

## Exact fixes

1. Add a read-only `get_wildlife_catalog` tool (or extend `get_wildlife_status` with a `catalog` field) projecting `WILDLIFE_PROFILES` and `WILDLIFE_CONTROLS` so the agent can match controls to species without guessing ids.
2. For WF-05, consider applying a baseline "unprotected" factor only from fresh observations, and let each installed control reduce only its target species, so installing one control is never worse than installing none; at minimum document the current full-damage-for-untargeted-species rule in the tool description.
3. For WF-02, implement expired-control pruning before the cap check (see [stage-5-efficacy.md](stage-5-efficacy.md)).
