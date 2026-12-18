# Hidden-pressure-threshold farmer — agent-readiness audit

**Lens:** hidden wildlife/pest pressure stays unpublished while noisy sightings and economic thresholds still drive real treatments.

**Persona:** an AI agent playing one fixed-seed (`--seed 1`) 365-day season through the public tool surface only. No live model provider was invoked. Per operator constraint, **no tests, scripts, or dispatcher probes were run**; every finding below is derived from current source/docs via static file/symbol evidence with a live-caller chain. Runtime behavior was not re-probed.

**Verdict: NOT READY.** The mechanics are largely live: the `wildlife` RNG stream is isolated and seed-addressed, `wildlifePressure` is engine-only truth, `wildlifeObservation` is bounded noisy sightings that keep an all-zero draw at zero, `economicThresholdPressure` feeds both the install payback gate and the spray gate, and both `install_wildlife_control` and `spray_field` mutate state and post ledger entries. But the privacy contract fails in one decisive place: `get_wildlife_status` falls back to the **raw hidden `wildlifePressure` draw** when a sighting is stale and publishes economic figures invertible from it, while simultaneously reporting `observedPressure: null`. A second derived leak is the exact `fieldDamageFactor`, and the default install payback gate consumes hidden pressure when the sighting is stale, producing a refusal the agent cannot explain.

## Stage documents (section 3 of the prompt)

| # | Stage | Document | Headline |
|---|-------|----------|----------|
| 1 | Stream isolation | [01-stream-isolation.md](01-stream-isolation.md) | `wildlife` is a registered, seed/day/field-addressed stream; stateless draws. **Works.** |
| 2 | Hidden pressure | [02-hidden-pressure.md](02-hidden-pressure.md) | `wildlifePressure` is engine truth with no direct tool return, but has a tool-layer fallback caller. **Partial.** |
| 3 | Noisy sightings | [03-noisy-sightings.md](03-noisy-sightings.md) | `wildlifeObservation` is bounded and zero-preserving; only noisy values are published. **Works (minor gaps).** |
| 4 | Economic threshold | [04-economic-threshold.md](04-economic-threshold.md) | `economicThresholdPressure` drives install payback, spray refusal and damage floor — but stale gating reads hidden truth. **Partial.** |
| 5 | Treatment | [05-treatment.md](05-treatment.md) | `install_wildlife_control` and `spray_field` mutate state and charge the ledger. **Works.** |
| 6 | Leak check | [06-leak-check.md](06-leak-check.md) | Raw draw never returned directly, but stale-price economics and damage factor leak derived hidden values. **Suspected seam confirmed.** |
| 7 | Determinism | [07-determinism.md](07-determinism.md) | All draws seed/day/field/index addressed; `--seed 1` reproducible statically. **Works; not re-probed.** |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | Treatment changes yield and cash; no committed wildlife counterfactual. **Partial.** |

See [findings-and-fixes.md](findings-and-fixes.md) for the severity-ranked findings and exact file/symbol fixes.

## Evidence labels

- **source-verified** — read in this checkout.
- **committed-artifact** — committed doc/artifact (including other report trees, used as historical leads only).
- **runtime-probed** — none (operator forbids tests/probes).
- **historical** — CHANGELOG / lat.md past change.

## Docs read for intent (section 1)

All non-test Markdown directly under `lat.md/` (excluding `lat.md/tests/**` and `lat.md/.cache/**`) were treated as the design baseline; `plans/`, `core_plans/`, `future_plans/` and `deferred/` docs were not read. Emphasis: `lat.md/precision-agronomy.md#Pest pressure`, `#Vertebrate pests`, `#Seeded pressure`; `lat.md/design-decisions.md#Determinism first`; plus `lat.md/tools.md`, `tool-catalog.md`, `tool-plumbing.md`, `public-api.md`, `state-seams.md` and the root `README.md`.

## Scope guardrails honoured

Farmer home life, succession, beneficial insects, disease models and landlord complaints were only considered where hidden pressure directly changes them (sunflower bird-damage projection and the `crop_damage` complaint kind are noted as settlement consumers). No live provider, no tests, no source/config/doc edits.
