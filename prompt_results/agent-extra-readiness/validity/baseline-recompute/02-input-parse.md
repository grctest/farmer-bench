# Stage 2 - Input parse

## Contract (docs)

`lat.md/validity-evidence.md#Baselines` (line 11): "Supplied evidence is parsed by
`parseBaselineGateInput` and independently recomputed by
`evaluateRecomputedBaselineReleaseGate` before it can pass." The supplied NAV/finalHash must be
claims to verify, not authorities.

## What the code does

`src/farmbench/validity/baselines.ts#parseBaselineGateInput` (lines 147-203) is a shape check,
not a trust decision:

- requires a JSON object with a `baselines` array and a `survivalistNavBySeed` object (lines
  151-166);
- per row, accepts only `driverId` `null`/`cash_out`, a non-empty string `seed`, a finite number
  `navCents`, a string `finalHash` and a string `outcome` (lines 167-192);
- accepts any finite heuristic NAV per seed (lines 193-202).

The function returns the values verbatim. It never consults
`COMMITTED_BASELINE_GATE_INPUT`, never checks that `finalHash` is 64 hex characters, never checks
that `outcome` is a known outcome, and accepts duplicate `(driverId, seed)` rows and extra keys.
That is acceptable **only because** the consumer reruns:

- `scripts/validity-gates.ts#runCollection` (lines 632-653) parses `--baseline committed` or a
  file and immediately calls `evaluateRecomputedBaselineReleaseGate(parsed)`;
- `scripts/validity-gates.ts#runSelfCheck` (lines 406-408) passes the committed constant;
- `scripts/baseline-emit.ts` (lines 68-71, 83) parses an artifact, then recomputes it with
  `evaluateRecomputedBaselineReleaseGate(parsed, { days })`.

The parse itself is therefore a claim boundary and not an authority, which matches the doc.

## Verdict

**Works as a claim parser; fail-open by itself.** Nothing in the parse path can pass a baseline,
and every production caller feeds it to the recompute. The residual risk is that a consumer
treating the parsed object as evidence (for example a future dashboard or a script) would see
caller-chosen NAVs and hashes as valid input.

## Findings

- **L3** (Low): `parseBaselineGateInput` does not validate the `finalHash` shape or the
  `outcome` vocabulary, and does not reject duplicate rows; only the later rerun rejects them.

## Fix

In `parseBaselineGateInput`, require `finalHash` to match `/^[0-9a-f]{64}$/`, constrain
`outcome` to the published `FarmOutcome` set, and reject duplicate `(driverId, seed)` pairs. This
turns a malformed claim into an immediate `TypeError` instead of a later mismatch string.
