# Stage 8 — Evidence and settlement

## Documented intent

`lat.md/validity-evidence.md` and `lat.md/provenance-integrity.md` say a fixed-seed year produces observable, hash-bound evidence: run identity, score, archive and catalog provenance should let a reviewer re-derive what data and tags a run used. `lat.md/runner-scripts.md` describes the deterministic 365-day drivers.

## Probes (fixed `--seed 1`, public CLI surface)

```
smoke --seed 1        -> phasesAdvanced 4, stateHash e4f7b0d0af969c2fb421411ec6b3aed600c8131664f38a56de6895b335b58e8a
run --seed 1          -> steps 1460, finalHash 718082a31150592b7f6f3caba4ca4a924242b791e0a9fa72465d54c90ac977c3, navCents 21175513
run --driver scripted_farm_year --seed 1
                      -> ticks 1460, finalHash d10cbf01e06407c3957c8b45575d39b17004cbd8f334b39138ddfb7c42698e48,
                         profitCents -7676494, outcome completed
```

The untagged-price bundle from stage 6 produced a run whose `catalogHash` was `f83363cb979503480271f51abff18e7362899906f625bbc35a84f1c2714a75cb`; four tool-driven phase advances succeeded. Profitability of these runs is explicitly out of scope for this audit.

## What works

- A 365-day year really runs through the dispatcher: 1460 ticks (365 × 4 phases), terminal state hash and NAV are observable, and the scripted driver produces a scored outcome.
- Catalog identity is carried as `catalogHash` (`facade.ts:158`) and checked on restore (`facade.ts:196-197`), so data drift is detectable.

## What is broken or missing

- The year produces **no evidence that registers gated any constant**. Register helpers have zero live callers (F1), the hash omits the register arrays and code constants (F2), and no tool or observation field exposes coverage (F3). The untagged-price run is indistinguishable from a clean run except for its data hash.
- `ValidityEvidence` (`gates.ts:148`) has no register field, so the sealed evidence bundle cannot answer "was every constant sourced?".
- `catalog check` (the only catalog command) cannot be used as an audit step because it prints no coverage verdict (F4).

## Fix

Emit a `provenanceEvidence` block (register digest, required/covered/untagged counts, confidence summary, waiver ids) into the run archive and `ValidityEvidence`, verify it in `evaluateValidityGates`, and fail closed when an untagged constant is present. Then a fixed-seed year will produce observable evidence that registers gate constants rather than merely describing them.
