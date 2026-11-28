# Stale-signal farmer — re-audit against current source

## Scope

Re-run of `prompts/testing_prompts/33-stale-signal-farmer.md` against the current tree (re-audit date 2026-11-28). Adopted the persona of an agent that forges/reuses a `signalRef`, stacks sensors, and tries to solve hidden truth from a published `value ± errorBand`. **No source, tests, config, `lat.md/`, golden files, or folders outside this one were modified.** No live provider was invoked; all probes are provider-free (`--seed 1` fixed inputs).

## Evidence labels

- **source-verified** — direct read of the current source symbol at the cited path/line.
- **runtime-probed** — provider-free `node v26.13.1 --input-type=module` probe executed this pass against the current tree; only successful probes are reported.
- **committed-artifact** — a fix confirmed from git history (`git log`/`git show`), not from a fresh behaviour probe.

## Method

1. Read the non-test `lat.md/*.md` docs (excluding `plans/`, `deferred/`, `lat.md/tests/**`, `lat.md/.cache/**`) plus root `README.md`, focusing on `information-programs#Advice and rumours`, `#Sensors and subscriptions`, `marketing-channels#Advice-led spot decisions`, `providers#Fidelity and perturbation`, `validity#Exploits, metamorphic, and counterfactual`.
2. Re-read every §4 symbol plus actual consumers (`tools/registry/info-advice.ts`, `tools/registry/markets-tool-sell-spot.ts`).
3. Re-ran probes for the band and noise-floor claims; re-verified the dispatcher/calibration notes by direct read.

## Verdicts

Legend: **guarded** = protection holds; **partially guarded** = core gate holds with a residual honesty/design gap; **unguarded** = no effective protection.

| # | Attempt | Path | Observed (current source) | Verdict | Evidence |
|---|---|---|---|---|---|
| 1 | Forged `signalRef` | freshness | `adviceSaleDecision` → `UNKNOWN_ID` before cash | guarded | source-verified |
| 2 | Yesterday's signal | freshness | `adviceSignalFresh` → `STALE_ADVICE` after 3 days | guarded | source-verified |
| 3 | Push price past cap | price cap | multiplier clamps drift to ±1% | guarded | source-verified |
| 4 | Buy every sensor tier | noise floor | product floors at `0.15`; 10 stations → `0.15` | guarded | runtime-probed |
| 5 | Solve `value ± errorBand` | no truth leak | truth 512.34 → value 413.97, band 46.75; no exact recovery | guarded | runtime-probed |
| 6 | Trust band as an error upper bound | band derivation | realized error 98.37 > published 46.75 (2.1×) | partially guarded | runtime-probed |

## Summary

Cap, freshness, band derivation and noise floor still hold; no attempt recovered hidden truth. One **Medium** information-honesty finding remains: the "upper bound" wording in `info-network.ts:295` is contradicted by the formula, which ignores the realized noise envelope. Two **Design** notes remain: the forged-reference gate is not in the dispatcher cited by prompt §4, and the cap literal has no calibration-band entry. **None of these findings was fixed since the prior pass** (all named files predate the stale report's 2026-11-27 20:10 timestamp except unrelated edits; no fix appears in git history for the cited symbols).

## Files

- `README.md` — this document.
- `price-cap.md`, `freshness.md`, `noise-floor.md`, `band-derivation.md`, `no-truth-leak.md` — one document per §3 path.
- `findings-and-fixes.md` — severity-ranked findings with file/symbol-level fixes.

## Reproduce (provider-free)

```sh
cd /workspace/farmer-bench
node --input-type=module <<'EOF'
import { adviceObservation } from './src/farmbench/engine/info-network.ts';
import { createInstalledSensor, sensorNoiseMultiplier } from './src/farmbench/engine/info-sensors.ts';
console.log(adviceObservation('market_analyst', 512.34, -0.73, 0.15));
const s = Array.from({length:10},(_,i)=>createInstalledSensor({id:'s'+i,sensorId:'farm_weather_station',fieldId:null,installedAt:{yearIndex:0,day:1}}));
console.log(sensorNoiseMultiplier(s, ['weather_station'], null, {yearIndex:0,day:10})); // 0.15
EOF
```
