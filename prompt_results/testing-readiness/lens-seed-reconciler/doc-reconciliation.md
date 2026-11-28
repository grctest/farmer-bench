# Doc reconciliation — lens-seed reconciler

审计路径 5: name which conflicting doc claim was wrong and cite the artifact entry that settles it — then verify whether it is still wrong on current source.

## Intent (lat.md)

`lat.md/validity-evidence.md#Counterfactual lens harness` previously claimed a "profitable-seed floor so no lens is graded on a losing seed" and that seed 3 was profitable. `lat.md/environmental-sales-remediation.md#NAV and counterfactual evidence` already stated the accurate version ("graded on the published seed-selection fallback rather than a guaranteed profitable year"). `lat.md/agent-readiness.md#V4 scenario sweep (current implemented state)` cited a seed-3 NAV figure.

## Current source (post-fix)

- `lat.md/validity-evidence.md:15-17` — **now correct**: "seed selection falling back to seed 3 because no published seed is currently profitable"; tries `['2','3','1']` and falls back; "the committed artifact reports all three seeds unprofitable".
- `lat.md/environmental-sales-remediation.md:33` — **correct**: "graded on the published seed-selection fallback rather than a guaranteed profitable year".
- `lat.md/agent-readiness.md:53,79,89` — **now correct**: 120 deltas, all three seeds unprofitable (−20,105,289 / −26,548,381 / −13,077,812). The false "+1,315,119 cents" seed-3 figure is gone.
- `lat.md/v6-remediation.md` and `lat.md/remediation-state.md` — profitable-seed claims replaced with the fallback wording.
- Root `README.md:3` — states all three published seeds unprofitable and flags checked bidirectionally.
- **committed-artifact** settling entry: `docs/reference/scripted-year-baseline.json` → `attempts[2]` seed `3`, `profitCents: −13,077,812`, `profitable: false`; every `lensCounterfactuals` row has `seed: "3"`.

## Observed state / rejection codes / score effect

- **source-verified:** all previously-wrong doc claims in the audit read-set have been corrected; the artifact was not changed. The only residual stale *prose* is in source comments (`scenario-library.ts:717,829,841,844`, tracked as F-1).
- **committed-artifact:** the seed-3 negative profit figure is the authoritative settlement of the old doc conflict.
- No rejection codes or score effects — this is documentation reconciliation.

## Verdict

**RESOLVED.** The prior audit's "which claim is wrong" answer (`validity-evidence#Counterfactual lens harness`) has been fixed in `lat.md/`; re-running the check confirms doc/artifact agreement. No open doc finding remains in the read-set.

## Fix (proposal only)

None for `lat.md/`. Keep the source-comment fix from `seed-selection.md` (F-1) and the proxy-distinctness sentence from `terminal-hashes.md` (F-2).

**Evidence:** source-verified + committed-artifact.
