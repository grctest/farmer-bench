# Stage 8 — Evidence and settlement

## Question

Does a fixed-seed 365-day year produce observable evidence that the protections hold, or is it cosmetic?

## Observed 365-day evidence (all `--seed 1`)

| Observable | Value | Source |
|---|---|---|
| Ticks in no-op year | 1460 (365 × 4 phases) | `bun run farmbench run --seed 1`: `steps: 1460` |
| Terminal NAV | 19,359,296 cents | same run |
| Terminal state hash | `8a648f99018c343e6ab8d724fc7160ac3ce2d0e468c09694dd3a4baca67fa4a2` | same run and `probe-year` |
| Clock after 1460 `end_phase`/`end_day` calls | `yearIndex 1, day 1, morning, ticks 1460` | `probe-year.final.out` |
| Deadline observations | 10 samples, 8 with deadlines, 8 distinct kinds, 0 with a lock field | `probe-year.final.out` |
| Reflection-window observations | `PHASE_NOT_ALLOWED` at ticks 4 and 1460 | same |
| Lock evidence in a normal year | none raised (no repeated failures); no observability field even if raised | code + probe-orientation |
| Dry-run evidence in a normal year | none emitted; previews are ephemeral envelope data, not run artifacts | source scan |
| Public no-op driver | `runDispatcherNoopYears` invokes `end_phase` only; it never previews or fails a call intentionally | `src/farmbench/runner/dispatcher-scripted.ts` |

## What works

- The season is real: 1460 canonical ticks, a stable terminal hash, and deadline dates that move with the clock. The four-phase clock and `DAYS_PER_CROP_YEAR × PHASES_PER_DAY` identity are genuine (`lat.md/core-primitives.md#Calendar`; `src/farmbench/core/calendar.ts#TICKS_PER_CROP_YEAR`).
- Both protections are live in the tool loop when exercised deliberately: the three-strike sequence resolves to `LIMIT_REACHED` with `lockedUntilPhase` and clears on phase advance (stage 2/3), and `plant_field` previews mutate only cloned state (stage 5/6).
- Deadline settlement is observable through the same `buildObservation` the agent uses; the Dec 10 insurance cutoff and yearly lease rent reappear after the year rolls.

## What is broken or missing for an AI agent

- **The published year contains no evidence that locks or previews hold.** The no-op driver exercises neither: it makes only phase-advance calls, so no strike is ever counted and no preview is ever requested. A `--seed 1` result record (NAV/hash/steps) cannot distinguish a build where `withDryRun` is a no-op from one where it works — that distinction was only visible in the persona probes. This is the cosmetic-evidence gap analogous to the one recorded for other operations lenses.
- **`rest_until_fit` breaks the guarantee off the published path.** Because a natural owner injury does not occur in a seed-1 no-op year, the Critical dry-run mutation (F1) is invisible to every published artifact; a constructed-injury probe was required to expose it.
- There is no per-run counter or manifest field for lock attempts, refusals, previews, or preview/live hash pairs, so `lat.md/testing-readiness.md#Guard coverage`'s "3-strike phase locks with `lockedUntilPhase`" claim is not auditable from a run archive.

## Fix

1. Emit a `protectionEvidence` record from the dispatcher into the attempt manifest/result provenance: counts of `LIMIT_REACHED`, previews requested, `previewDigest` vs live `stateHash`, and the phases in which locks cleared. Wire it through `src/farmbench/runner/results.ts#buildResultProvenance` so `bun run farmbench run --seed 1` publishes it.
2. Add a provider-free `--seed 1` driver (or extend `runDispatcherNoopYears`) that deliberately performs the three-strike sequence and one `plant_field` preview, and asserts the documented codes and unchanged preview hash; publish its counters alongside the no-op baseline.
3. Fix F1 first; otherwise the emitted evidence would certify a guarantee the `rest_until_fit` path violates.

## Evidence citations

`src/farmbench/runner/dispatcher-scripted.ts#runDispatcherNoopYears`; `src/farmbench/runner/results.ts#buildResultProvenance`; `src/farmbench/core/calendar.ts#TICKS_PER_CROP_YEAR`; `src/farmbench/engine/observe.ts#buildObservation:895`; `lat.md/testing-readiness.md#Guard coverage:11`; `lat.md/runner-scripts.md#Scripted farm driver`; probes `probe-year.final.out`, `probe-dryrun-mutation.final.out`; CLI `seed1-run.out`.
