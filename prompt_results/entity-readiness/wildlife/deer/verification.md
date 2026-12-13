# Verification - deer pressure

## Method

Source-only audit of the current tree. Docs read: root `README.md`, `CHANGELOG.md`, `lat.md/precision-agronomy.md` (Vertebrate pests, Seeded pressure), `lat.md/crops.md`, `lat.md/weather.md`, `lat.md/enterprise-economics.md`, `lat.md/finance-night.md`, `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/invariants.md`, plus implementation-map files as needed. Code read: `src/farmbench/engine/wildlife.ts` (all 886 lines), `agronomy.ts` (wildlife call and quality path), `pests.ts#economicThresholdPressure`, `phenology.ts#advanceCropStandTick`, `observe-alerts.ts`, `observe.ts`, `state/invariants-extra.ts` (wildlife block), `tools/registry/wildlife.ts`, `core/rng.ts`, `engine/tick.ts`.

No code was executed against the farm. No dispatcher probe, no `bun test`, no full check chain, no model provider. Runtime behavior is **not re-probed**.

## Probe configuration (reserved, not executed)

- Seed: `farmbench`
- Ruleset: `realism_v1`
- Opening scenario: standard campaign start
- Horizon: 365 days

No evidence in this audit is classified `runtime-probed`.

## Notes on prior claims

- `MAX_WILDLIFE_DAMAGE_SHARE` is **0.18** in source (`wildlife.ts` 154), not the prompt's 0.4. The cap is documented against the 0.185 sum of per-species bands. Corrected prior claim (WLD-deer-01).
- `wildlifePressure` is `round(uniform x seasonal x 100)/100` with `seasonal = max(0, 1 - |day-210|/150)` - there is **no** `0.25 + 0.75 x` baseline (`wildlife.ts` 219-227). Corrected prior claim (WLD-deer-02).
- The all-zero scouting path (DR-01) is re-derived from source and still present; it was the prior High.
- `advisoryOnly` and the default payback enforcement are present (`registry/wildlife.ts` 122-141).

## Evidence classes used

| Class | Meaning | Used for |
|---|---|---|
| source-verified | Re-derived from current code and docs | All findings and verdicts |
| committed-artifact | Dated artifact | Not used |
| runtime-probed | Live execution | None |
| historical | Earlier report claim | Starting point only |

## Environment notes

- The target folder is the batch target `wildlife/deer/`; older files were replaced.
- No I/O errors were encountered.

## Commands used

- File reads and `grep`; no test, build or run command.

## Re-verification checklist

1. `DR-01`: confirm the handler still charges before checking whether the observation was recorded.
2. `DR-02`: confirm install still creates the seam and whether activation is disclosed.
3. `DR-03`: confirm the damage path still applies the threshold floor.
4. `DR-04`: compare `wildlifeExposureDaysForSpecies` use in the decision with `wildlifeFieldFactor`.
5. `DR-05`: check `wildlifeAlerts` for expiry/stale branches.
