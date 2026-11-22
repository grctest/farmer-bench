# Stage 3 — Policy identity

Confirm `SCORING_POLICY_HASH` binds both haircut tables and `SCORING_POLICY_VERSION`, without source editing or a runtime knob.

## Source of truth

`src/farmbench/engine/scoring.ts:381-396`:

```
export const SCORING_POLICY_VERSION = 'farmbench-scoring-v1';
export const SCORING_POLICY_HASH = canonicalHash({
  version: SCORING_POLICY_VERSION,
  forcedHaircuts: FORCED_LIQUIDATION_HAIRCUTS,
  holdingHaircuts: RAW_HAIRCUTS,
  outcomeBasis: { completed: 'holding', other: 'forced' },
});
```

`FORCED_LIQUIDATION_HAIRCUTS` (`scoring.ts:342-357`) is the 14-bucket forced table; `RAW_HAIRCUTS` (`scoring.ts:363-378`) is the all-par holding table. Both are hashed. `forcedLiquidationBreakdown` (`scoring.ts:474-479`) consumes the forced table at runtime; `computeNav` (`scoring.ts:322-327`) consumes the holding table. So the hash describes exactly the two live bases.

## Probe (no source edits, no runtime knob)

`.audit-harness2.ts` recomposed the hash from the exported constants and mutated one input at a time:

```
HASH_RECOMPOSITION_MATCHES=true
VERSION_BUMP_CHANGES_HASH=true
HAIRCUT_CHANGE_CHANGES_HASH=true
```

i.e. recomposition equals the constant; changing only the version string changes the hash; changing only `machinery` from 0.75 to 0.7 changes the hash. There is no haircut override parameter in `scoreFarmRun` or the dispatcher — confirming the prompt's warning that a runtime-knob probe is the wrong test.

## Live caller chain

`SCORING_POLICY_HASH` → `src/farmbench/season/attempt.ts#buildAttemptProvenance:288-291` → `src/farmbench/runner/results.ts#buildResultProvenance:527` → `ResultProvenance.scoringHash` → `resultProvenanceFingerprint` → sealed record. This is the only production caller (grep over `src/`, `scripts/`, `tests/`). `SCORING_POLICY_VERSION` has no external caller; it is consumed only inside the hash expression, which is sufficient for version binding but means the version is not independently stored in the sealed record (see F1 fix).

## Verdict

Policy identity is correctly composed and live. The defect is downstream: verification never compares the sealed `scoringHash` back to this authoritative constant ([05-tamper-probe.md](05-tamper-probe.md)).
