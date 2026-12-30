# 02 — Input parse

**Stage question:** trace parsing the baseline gate input; are NAV and finalHash treated as claims to verify?

## Code path

`src/farmbench/validity/baselines.ts#parseBaselineGateInput` (lines 147-203) is the only parser for a `--baseline` evidence file:

- rejects a non-object, a missing `baselines` array, and a missing/array `survivalistNavBySeed` (lines 151-166);
- for each row requires `driverId ∈ {null, cash_out}`, a non-empty string `seed`, a finite number `navCents`, a string `finalHash`, a string `outcome` (lines 179-188);
- requires every `survivalistNavBySeed` value to be a finite number (lines 194-200);
- returns the values **verbatim** as `{ baselines, survivalistNavBySeed }`.

Live callers:
- `scripts/validity-gates.ts:656-662` (`--collect --baseline <file|committed>`)
- `src/farmbench/validity/publish-gate.ts:104-111` (`farmbench validity|publish --baseline <file|committed>`)
- `scripts/baseline-emit.ts:68-71` (`--check`) and `:83` (self-check of emitted artifact)

## Are NAV and finalHash claims?

Yes, structurally: they are returned as data and the only live consumer is `evaluateRecomputedBaselineReleaseGate`, which recomputes before comparing. No live path calls the advisory `evaluateBaselineReleaseGate` with parsed input (grep: the only non-test caller is `baselines.ts:281`, which passes the *recomputed* `verifiedNav`).

## What is not validated

1. **Artifact provenance is silently dropped.** `scripts/baseline-emit.ts:75-82` writes `kind`, `schemaVersion`, `engineVersion`, `seed` and `days`, but `parseBaselineGateInput` returns only `{ baselines, survivalistNavBySeed }`.
   - `runtime-probed`: `parseBaselineGateInput({...fabricated, engineVersion: '0.0.0-fabricated', days: 1})` returned only the two fields — the fabricated version and horizon did not survive or get rejected.
   - Consequence: a baseline file recorded under a different engine build is accepted with no version comparison (`ENGINE_VERSION` is never consulted), so "does a `--seed 1` rerun reproduce this file's build" is unanswerable.
2. **`finalHash` is only typed as string.** An empty string, `'deadbeef'` or any short token parses without complaint (`runtime-probed`).
   `outcome` is likewise any string — `parseBaselineGateInput` will accept `outcome: 'anything'`; the mismatch is only caught later by the recompute.
3. **No seed/driver dedupe or bound**: the same `(driverId, seed)` may appear twice; the recompute loop would iterate both.
4. **Horizon claim dropped**: `days` is never returned to the caller, so the gate always recomputes at its own default 365 (see 05 and F4).

## Trust boundary

`parseBaselineGateInput` alone cannot pass or fail anything — it is a pure shape gate and treats every number and hash as an untrusted claim. That is correct. The gap is that it discards the provenance that would let the gate refuse a stale-engine artifact at parse time.

## Verdict for this stage

- **Works:** supplied `navCents` / `finalHash` / `outcome` / heuristic NAV are parsed as claims and verified downstream; malformed shapes throw `TypeError` (fail closed).
- **Broken / missing:**
  - `finalHash` shape is not checked (any string, including `''`, passes);
  - artifact-level provenance (`engineVersion`, `days`, `schemaVersion`) is parsed away;
  - no committed-seed check (a caller can supply a seed other than `'1'` and the gate will bless the recompute of that seed);
  - **no agent can reach the parser** — it is CLI-only, not a registered tool (`rg` over `src/farmbench/tools/` finds no `baselines` import).
- **Fix:** in `parseBaselineGateInput`, require `typeof finalHash === 'string' && /^[0-9a-f]{64}$/.test(finalHash)`, return `engineVersion`/`days`/`schemaVersion`, and have `evaluateRecomputedBaselineReleaseGate` fail closed when `engineVersion !== ENGINE_VERSION` or `days !== 365` (or recompute at the supplied `days`). Add a `--baseline` reachability note to `get_validity_status`'s `publicationCommand`.

