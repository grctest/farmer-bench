# Hidden-pressure-threshold farmer — readiness audit index

Scope: one narrow systems lens — **does hidden wildlife/pest pressure stay unpublished while noisy sightings and economic thresholds still drive real, settled treatments?** The audit adopts an AI agent playing a fixed `--seed 1` 365-day season through the public tool surface (`createRun` → `createSession` → `invokeTool`), scouting with `scout_wildlife`/`scout_field`, reading `get_wildlife_status`/`get_scouting_history`, and treating with `spray_field`/`install_wildlife_control`. It verifies that every stage is exposed, reachable, and functional (real state mutation and settlement), and that the hidden `wildlife` draw never leaks. It does **not** audit broad profitability, home life, succession, beneficial insects, disease models, or landlord complaints (scope guardrails, section 5 of the prompt).

## Probe setup

All observed results below come from actual runs, never authored values. The working bun is `/workspace/.tools/bun` (declared via `export PATH="/workspace/.tools:$PATH"`), and every probe set `export FARMBENCH_DATA_DIR=/tmp/opencode/probe-information-16` to avoid parallel-run lock conflicts. No live model provider was invoked.

A transient concurrent edit to `src/farmbench/engine/soil-grading.ts` briefly broke module parsing mid-audit; one intermediate run used a byte-verified mirror with only that unrelated file repaired (the precedent in `agent-extra-readiness/validity/publication-gate/README.md`). The live tree was repaired and **all final numbers below were re-run against the live tree**. Probe scripts are preserved under [`probes/`](probes/).

| Probe | Command | Observed result |
|---|---|---|
| Working bun + plumbing | `bun run farmbench smoke --seed 1` | 4 phases advanced, `stateHash: e4f7b0d0af969c2fb421411ec6b3aed600c8131664f38a56de6895b335b58e8a`, notice "does not run farm mechanics" |
| Fixed-seed no-op year | `bun run farmbench run --seed 1` | 1460 steps, `finalHash: 711bd4de900604013d369f0405dd6ee094a88d1f5f3082f6490496aaaa530d13`, `navCents: 24825777` |
| Registry exposure | `probes/probe-main.ts` (`TOOL_REGISTRY`) | 403–407 tools (concurrent adds); `wildlifeTools = [scout_wildlife, install_wildlife_control, get_wildlife_status]`; `cropPestTools = [spray_field, scout_field, scout_field_visit, get_scouting_history]` |
| Wildlife dispatcher loop | `probes/probe-main.ts` (day-97 corn on F-001) | `scout_wildlife` OK, fee 2500¢; hidden deer **0.34** vs published deer **0.23**; `get_wildlife_status` returns only noisy values; `install_wildlife_control deer_fence` OK, 208000¢, efficacy 0.78, control `WC-0-97-1` |
| Ledger/NAV settlement | `probes/explore.ts` (bare F-001) | install deer_fence `costCents: 208000`, `navCents 26583500 → 26375500` (exact −208000) |
| Damage-factor inversion | `probes/probe-main.ts` (same cropped field) | `factorNoSeam: 1`, `factorScoutOnly: 1`, `factorWithControl: 0.962` at hidden deer 0.34 |
| Determinism | `probes/probe-main.ts` (two identical seed-1 builds vs seed 2) | `sameSeedHiddenEqual: true`, `sameSeedObservationEqual: true`, `differentSeedHiddenEqual: false` (seed1 deer 0.34, seed2 deer 0.32) |
| Economic-threshold spray gate | `probes/probe-threshold.ts` | `scout_field` advice "above economic threshold: treatment is expected to pay", stored `treatment.treat: true`, `economicThreshold: 0.07`; with stored `treat: false` → `spray_field` code `BELOW_ACTION_THRESHOLD` |
| Free noise control | `probes/probe-noise.ts` | same day/state: `noiseMultiplier:2` → deer 0.12/goose 0.41; `noiseMultiplier:0.5` → deer 0.29/goose 0.21 (hidden deer 0.34/goose 0.14); both cost 2500¢ |
| Stale sighting | `probes/probe-stale.ts` | day 97 scout → observedPressure 0.27; day 137 status **still 0.27** while `freshObservationLater: false` and `alertCountLater: 0` |
| Static live-caller count | `grep -rn` over `src/` (excluding `public/`, `api-manifest`) | `economicThresholdPressure`, `pestDegreeDayPressure`, `pestLossBand`, `pestDailyGrowth`, `projectResistanceTrajectory`: **1 ref each — the definition only**; `pestTreatmentDecision` is live in `field-work.ts#pestEpidemiologyAdvice:1438` |

## Stage documents

1. [Stream isolation](01-stream-isolation.md) — `wildlife` stream, seed/day/field addressing, cross-domain independence.
2. [Hidden pressure](02-hidden-pressure.md) — `wildlifePressure` draw, crop gating, seasonal band, no publication.
3. [Noisy sightings](03-noisy-sightings.md) — `wildlifeObservation` noise bounds, zero shortcut, caller-controlled multiplier, repeat scouting.
4. [Economic threshold](04-economic-threshold.md) — crop-pest threshold gate that works vs the named dead helper and the missing wildlife threshold.
5. [Treatment](05-treatment.md) — `spray_field` and `install_wildlife_control` exposure, ledger charge, control records.
6. [Leak check](06-leak-check.md) — every tool/notice/alerts path checked against the raw hidden draw.
7. [Determinism](07-determinism.md) — seed reproducibility and stream isolation under `--seed 1`.
8. [Evidence and settlement](08-evidence-and-settlement.md) — does pressure-driven treatment change quality, yield, cash and NAV.

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **Critical** — `wildlifeFieldFactor` returns 1 whenever a field has no control, so hidden pressure causes zero damage until the agent buys a control — and buying one *creates* damage while charging cash (seed-1 factors 1 → 1 → 0.962).
2. **High** — `economicThresholdPressure` and four sibling pest helpers named in `lat.md/precision-agronomy.md#Pest pressure` have zero live callers; the live threshold math is a duplicate in `pestTreatmentDecision`.
3. **High** — the wildlife treatment path has no economic-threshold decision at all: `install_wildlife_control` charges $2,080 on a noisy 0.27 sighting with no payback check, while crop-pest `spray_field` is genuinely threshold-gated.

## Documentation grounding

Design intent read before touching code: all non-test `lat.md/*.md` files plus root `README.md` (no `plans/`, `deferred/`, `lat.md/tests/**`, or `lat.md/.cache/**`). Primary anchors: `lat.md/precision-agronomy.md#Pest pressure`, `lat.md/precision-agronomy.md#Vertebrate pests`, `lat.md/precision-agronomy.md#Vertebrate pests#Seeded pressure`, `lat.md/design-decisions.md#Determinism first`, `lat.md/simulation.md#Determinism`, `lat.md/tools.md#Observations`, `lat.md/tool-catalog.md#Field and animals`, `lat.md/information-programs.md#Sensors and subscriptions`, `lat.md/community-welfare.md#Community standing`, `lat.md/invariants.md#Foundation and extra`, `lat.md/crops.md#Yield and harvest`.
