# Stage 7 — Action and settlement

## Question

Does an agent acting under any fidelity still settle against the same underlying state, or does the level change the run itself?

## Intended contract (docs)

`lat.md/providers.md#Fidelity and perturbation` states observability and perturbation "change what the model sees, never canonical state." `lat.md/catalog.md#Run configuration` says observability changes fidelity while "none of them change rules or scoring semantics." `lat.md/design-decisions#Determinism first` requires identical seed/actions to replay bit-identically. `lat.md/scoring#NAV and outcomes` defines NAV as the scored source of truth.

## What works

- **Session-only fidelity is genuinely view-only.** The `--seed 1` probe created a fresh `createRun({seed:'1'})` per level, attached `createSession(..., {observability: level})`, ran an identical call sequence (`get_observation`, then four `end_phase` calls), and got identical `stateHash 586620acd6…`, `nav 21134000`, identical clock `0/1/morning`, and identical codes `OK,OK,OK,PHASE_NOT_ALLOWED` at all four levels.
- **The provider-free scripted 365-day year also settles identically.** `runScriptedFarmYears('1',1,'dispatcher',undefined,{observability: level})` produced identical `finalHash b5ec822f7f…`, `nav 21374167`, `profit 240167`, `outcome completed`, `soldLots 1`, `cropRevenue 671688` for all four levels. This is the strongest evidence that fidelity is *not cosmetic*: the mechanic is live, deterministic and view-scoped when the level is carried only by the session.
- Mutation results are identical: `noisy` does not change handler codes or state (`lat.md/design-decisions` determinism contract holds on this path).

## What is broken or missing for an AI agent

- **The CLI no-op path stamps the level into canonical state.** `src/farmbench/runner/run-provenance.ts#applyRunProvenanceToState:99-119` writes `observability`, `perturbationProfile` and `profileIds` into `FarmState.runConfig`, which `src/farmbench/engine/facade.ts#stateHash` hashes. `src/farmbench/runner/dispatcher-scripted.ts:60-77` builds that provenance and applies it before driving a 1460-tick year. Probe results: identical `navCents 19359296` but four distinct `finalHash` values — `7d1a84cec8…` (full), `d2dd180ad5…` (noisy), `954bd333fb…` (delayed), `feb09cf595…` (missing); CLI `bun run farmbench run --seed 1 --observability <level>` reproduced all four. Identical physics is therefore published as four different run identities (finding F1).
- The same stamping seam explains why the scripted-year direct path (no `transformState`/provenance argument) stays identical while the CLI no-op path diverges — the divergence is a provenance-wiring defect, not a physics difference.

## Fix

1. Remove `observability`, `perturbationProfile` and their derived `profileIds` from the hashed `FarmState.runConfig` seam; keep them on the `FarmRun`/result/run-manifest provenance (`src/farmbench/persistence/run-manifest.ts#observabilityLevel`) where they belong as labels.
2. Make `applyRunProvenanceToState` (`run-provenance.ts:99-119`) a no-op for those label fields (leave `rulesetId`/`difficulty`, which genuinely change physics).
3. Add a metamorphic test asserting `stateHash` and 365-day `finalHash` are equal across `full|noisy|delayed|missing` for the same seed and identical call sequence.

## Evidence citations

`src/farmbench/runner/run-provenance.ts#applyRunProvenanceToState:93-119`, `src/farmbench/runner/dispatcher-scripted.ts:50-84`, `src/farmbench/engine/run-config.ts#resolveRunConfig:220-247`, `src/farmbench/engine/facade.ts#stateHash`; `--seed 1` probe fields `session level=… stateHash=586620acd6…`, `scripted level=… finalHash=b5ec822f7f… profit=240167`, `noop level=… finalHash=… nav=19359296`, CLI sweep `finalHash` values.
