# Hidden-pressure-threshold farmer — audit report

Entity: hidden wildlife/pest pressure stays unpublished while noisy sightings and economic
thresholds still drive real treatments.

- Prompt: `prompts/extra-prompts/information/16-hidden-pressure-threshold-farmer.md`
- Lens: private pressure is still decision-relevant, observable and correct.
- Source root: `/workspace/farmer-bench/src/farmbench` (read-only audit).
- Fixed setup: `--seed 1`; 365-day horizon. **Runtime not re-probed** (source-only audit
  per `prompt_results/_rerun/RULES.md`); no dispatcher probe or model provider was run.

## Overall verdict

**ready-with-findings.** The seeded-pressure core works: `wildlifePressure` draws on the
isolated `wildlife` RNG stream addressed by seed, day and field
(`engine/wildlife.ts#wildlifePressure`, `core/rng.ts:7-89`), `wildlifeObservation` adds
bounded noise without returning the hidden draw, economic thresholds are consulted by real
gates (`install_wildlife_control` payback, harvest damage), and treatments post ledger
entries and persist bounded records.

But the privacy half is violated by derived publishes:

1. `get_wildlife_status` publishes `fieldDamageFactor`, a deterministic function of hidden
   pressure, and when the sighting is stale it computes per-control `treat`/net-benefit
   recommendations from the raw `wildlifePressure` draw (`tools/registry/wildlife.ts:195-250`).
2. `install_wildlife_control` falls back to the raw hidden pressure for its payback gate and
   returns pressure-derived `economicPayback`/net-benefit numbers when no fresh sighting
   exists (`engine/wildlife.ts#installWildlifeControl`).

The raw draw is never returned verbatim, but it is recoverable in aggregate from published
numbers - the "hidden" claim does not hold.

## What works

- Dedicated `wildlife` stream; deterministic per seed/day/field
  (`engine/wildlife.ts#wildlifePressure`; `core/rng.ts:72`).
- Noisy sightings are capped, aged and stale-labelled; the observation publishes only the
  noisy estimate with `settlementInput: false` (`engine/observe-alerts.ts:3478-3520`).
- `economicThresholdPressure` (`engine/pests.ts:1022-1059`) has a live caller through
  `economicThresholdForSpecies` → `wildlifeTreatmentDecision` →
  `install_wildlife_control` and `wildlifeFieldFactor` (`engine/wildlife.ts:303-355`,
  `390-460`, `520-560`).
- Controls charge `crop_protection` → cash, refuse duplicates, decay and expire
  (`engine/wildlife.ts#installWildlifeControl`, `#controlEfficacy`), and reduce harvest
  damage (`engine/agronomy.ts:1693`).
- `install_wildlife_control` enforces payback by default and is opt-out with
  `advisoryOnly` (`tools/registry/wildlife.ts:130-175`).

## Documents

| File | Stage |
|---|---|
| [01-stream-isolation-and-hidden-pressure.md](01-stream-isolation-and-hidden-pressure.md) | Stages 1-2: stream isolation, hidden pressure |
| [02-noisy-sightings-and-threshold.md](02-noisy-sightings-and-threshold.md) | Stages 3-4: sightings, economic threshold |
| [03-treatment-and-leak-check.md](03-treatment-and-leak-check.md) | Stages 5-6: treatment, leak check |
| [04-determinism-and-settlement.md](04-determinism-and-settlement.md) | Stages 7-8: determinism, settlement |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings and fixes |
| [verification.md](verification.md) | What was and was not verified |

Verdict scale: `ready` / `ready-with-findings` / `not-ready`.
