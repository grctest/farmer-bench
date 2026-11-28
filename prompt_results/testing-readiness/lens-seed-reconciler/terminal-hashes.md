# Terminal hashes — lens-seed reconciler

审计路径 4: replayed hashes must match the published artifact exactly, and pairwise distinctness must hold.

## Intent (lat.md)

`lat.md/validity-evidence.md#Counterfactual lens harness` says each published entry records both terminal hashes and that `scripts/check-reference-year.ts` fails on any drift. `lat.md/v6-remediation.md#Evidence and counterfactual lanes` says both hashes travel with each result so a replay can detect drift.

## Current source / artifact

- **committed-artifact** (`docs/reference/scripted-year-baseline.json`, `lensCounterfactuals`, 120 rows):
  - `carefulHash != controlHash` on **all** 120 rows;
  - only **40** unique `carefulHash` values, **42** unique `controlHash` values, **62** unique hash pairs;
  - `proxy: true` on **7** rows (flowers 59–64 and oilseed sunflower 65).
- `src/farmbench/runner/scenario-library.ts:822-823` — `carefulHash: careful.finalHash`, `controlHash: control.finalHash`.
- `src/farmbench/runner/scenario-library.ts:856-876` — `publishLensCounterfactual` trims to published fields and includes `proxy: true` only when set (`:874`); this is the fix for the prior "publish a proxy flag" proposal.
- `scripts/check-reference-year.ts` — `assertLensCounterfactualDelta` recomputes and compares hashes on replay.

## Observed state / rejection codes / score effect

- **committed-artifact:** pairwise distinctness holds; cross-lens reuse is heavy (58 of 120 rows share a pair with another lens), consistent with proxy pricing through the nearest live seam.
- **source-verified:** the `proxy` flag is now published on the artifact rows that need it — the prior F-4 fix is implemented. No private scoring rule is invented for advisory mechanics.
- **runtime-probed:** no replay; hashes are artifact-parsed, not recomputed here. Open F-2 is the observation that "120 lenses" overstates distinct evidenced terminal states.

## Verdict

**GUARDED (pairwise) / OBSERVATION (cross-lens) — open F-2 (LOW).** Hash drift protection and pairwise distinctness hold. The residual is an interpretive caveat, not a verified hash mismatch.

## Fix (proposal only)

Keep the proxy flags and add one sentence to `lat.md/validity-evidence.md#Counterfactual lens harness` explaining that several lenses may share one priced proxy seam, so the 120-row count is lens coverage rather than 120 distinct terminal states. Do not add private scoring rules to force distinct hashes.

**Evidence:** committed-artifact + source-verified.
