# Stage 3 — Policy identity

Confirm `SCORING_POLICY_HASH` already binds both haircut tables and `SCORING_POLICY_VERSION`, so source editing is not the test.

## Trace

- `FORCED_LIQUIDATION_HAIRCUTS` (`src/farmbench/engine/scoring.ts:798-820`) is the forced table.
- `RAW_HAIRCUTS` (`scoring.ts:826-846`) is the holding table (all ones).
- `SCORING_POLICY_VERSION = 'farmbench-scoring-v3'` (`scoring.ts:849`).
- `SCORING_POLICY_HASH = canonicalHash({ version, forcedHaircuts, holdingHaircuts, outcomeBasis, qualityBasis })` (`scoring.ts:859-869`).

## Assessment

Both haircut tables and the version are literally inside the hashed object. Changing a haircut or the version changes the hash. This is exactly what the prompt requires; no runtime knob is needed and none was added. Note the table contains both `ecosystemCredits` and `ecosystemCreditsNavCents` (0.5) and `growing` (0.85) is mirrored as a legacy alias in `crop-valuation.ts:19-21` (SCORE-05).

## Gate

Effective. Evidence class: source-verified.
