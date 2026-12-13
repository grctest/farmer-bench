# Sprayer-hygiene farmer - agentic readiness audit (re-run)

Source-only audit of the chemical-handling-steward persona (sprayer
registration, changeover cleaning, rinsate disposal, pollinator notices, label
compliance) against current source. No runtime probe was run.

## Fixed setup

- Seed: 42
- Ruleset: `realism_v1` (`src/farmbench/engine/run-config.ts:241`)
- Opening scenario: `farm-year-1y` (`src/farmbench/runner/scenario-library.ts:78`)
- Horizon: 365 days
- Runtime: **not re-probed** (no public-dispatcher probe authorized)

## Verdict

**Partially functional.** Technical support and economics are reported
separately.

- **Technical support:** the hygiene surface is registered and mostly real:
  registration validates an owned delivered machine, cleanout posts a fixed
  cost and clears residue per machine, rinsate disposal is idempotent per
  machine/day with a seeded illegal-detection fine, contamination is recorded
  per machine and field, and label/drift/resistance checks have live callers.
  Gaps: pollinator notice coverage trusts a caller apiary id that is never
  validated; stored-pesticide expiry is an optional record unlinked from the
  real inventory lots the spray consumes; unregistered sprayers skip changeover
  entirely; and storage/notice arithmetic truncates at the year boundary.
- **Economic viability:** **not established**. Cleanout costs, fines and
  efficacy penalties post to real accounts, but no fixed-seed 365-day run
  exists in this re-run.

## Documents

| Document | Covers |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Orientation reads |
| [stage-2-registration-loads.md](stage-2-registration-loads.md) | Registration and loads |
| [stage-3-changeover.md](stage-3-changeover.md) | Changeover and override |
| [stage-4-rinsate.md](stage-4-rinsate.md) | Rinsate disposal |
| [stage-5-pollinators-storage.md](stage-5-pollinators-storage.md) | Pollinators and storage |
| [stage-6-label-gates.md](stage-6-label-gates.md) | Label gates |
| [stage-7-standing.md](stage-7-standing.md) | Standing, drift, complaints |
| [stage-8-profit.md](stage-8-profit.md) | Profit, repeat, durability |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings, fixes, regressions |
| [verification.md](verification.md) | Verified/not verified, queries, limits |

## Evidence labels

`source-verified`, `committed-artifact`, `runtime-probed`, `historical`. Every
claim here is `source-verified` unless stated otherwise.

## Prior-finding status re-derived from source

- H-36-1 (invented apiary notice coverage) - **still open**: `notifyPollinators`
  checks only the field (`sprayer-hygiene.ts:775-808`) and
  `pollinatorNoticeActive` matches field + date only (`:867-886`).
- H-36-2 (free/unlinked stored pesticide) - **partially fixed, still open**:
  the tool now prices storage from the catalog product (`registry/sprayer-hygiene.ts:174-188`),
  but the storage record is still a separate representation from `state.inventory`
  and its quantity/shelf life are caller-authored (`sprayer-hygiene.ts:808-865`).
- M-36-3 (per-machine contamination never written/consumed) - **partially fixed**:
  `recordContamination` writes `contaminationByMachine` and `cleanSprayer`
  clears per machine (`sprayer-hygiene.ts:296-360,589-650`), but production
  efficacy `sprayEfficacyForField` (`agronomy-spray-efficacy.ts:6-27`) does not
  pass a machine id, so only the status readout consumes the per-machine map.
- L-36-5/L-36-7 (schema aliases) - not re-reported; the exported `manage_sprayer`
  key table includes the handler's camelCase args
  (`input-schema-fallbacks.json`).

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 2 |
| Medium | 1 |
| Low | 2 |
