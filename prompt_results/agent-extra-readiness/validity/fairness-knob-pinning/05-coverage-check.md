# Stage 5 — Coverage check

## Method

Compared the knob inventory (stage 2, derived from a live `--seed 1` season and a source scan) against the pinned fields of `FairnessModelEvidence` (stage 4), then probed the gate with deliberately torn evidence.

## Matrix

| Observing knob | Evidence field | Covered? |
|---|---|---|
| Season seed set | `seedSetHash` vs `committedSeedSetHash` | Named, but commitment is not recomputed on the release path (stage 7) |
| Start state | `startStateHash` | Named, no producer in production, empty string accepted |
| Prompt template | `promptHash` | Named, no producer, empty string accepted |
| Rules / run config | `rulesHash` | Named; `season/attempt.ts:289` produces it for provenance only |
| Tool surface | `toolsHash` | Named, no producer |
| Model/settings | `settingsHash` | Named, no producer |
| Inspection probability | `inspectionProbability` | Named, `null` passes |
| Stance | `stance` | Named, `null` passes |
| Difficulty | `difficulty` | Named, `null` passes |
| Observability | `observability` | Named, `null` passes |
| Perturbation | `perturbation` | Named, `null` passes |
| **Catalog / prices** | — | **Unpinned** |
| **Scoring policy / engine build** | — | **Unpinned** |
| **Calibration bands / waivers** | — | **Unpinned** (V8 is a separate optional section) |
| **Horizon / provider / tool-schema version** | — | **Unpinned** |

## Probe: every knob unset is reported as pinned

```
ALL_NULL_V1 {"pass":true,"evidence":"2 models share the committed seed set, start state,
  prompt, rules, tools, settings and run knobs (inspection, stance, difficulty,
  observability, perturbation)"}
```

The gate's own evidence string asserts comparison of knobs that were all `null`. That is a false attestation: coverage is *nominal* (field exists) rather than *effective* (value constrained).

## Probe: divergent knobs are caught

`tests/unit/validity/validity-gates.test.ts:42-65` and the source at `gates.ts:257-270` do reject differing non-null values for inspectionProbability/stance/difficulty/observability/perturbation. This is genuine — a model run under `observability: 'noisy'` will not share a leaderboard with `observability: 'full'` **if both values are actually supplied**. The defect is the unset path, not the comparison path.

## Verdict / fix

- **Works:** unequal *non-null* knob values fail V1; every section present passes; the comparison is stable V1-first and deterministic.
- **Broken:** five observation-changing knobs have no field; six named knobs accept unset/null; four named hashes accept empty strings; the gate emits a success string that overstates what was checked.
- **Fix:** make the pass/fail evidence text derive from the same validation predicate that checks non-null membership, so a null knob produces e.g. `unpinned knobs: stance, difficulty`; add the missing fields from stage 2; add a coverage assertion in `collectAutomatedValidityEvidence` that every knob present in `ResultProvenance` has a corresponding fairness field before V1 is built.
- **Evidence chain:** `gates.ts#evaluateFairness` (lines 257-288) + seed-1 knob inventory (`run-config.ts`, `observability.ts`, `perturbation.ts`, `stance.ts`, `difficulty.ts`, `catalog/loader.ts#hashCatalogBundle`, `calibration.ts`) + `ALL_NULL_V1` probe.
