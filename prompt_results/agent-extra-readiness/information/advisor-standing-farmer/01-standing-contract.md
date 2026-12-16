# Stage 1 — Standing contract

Question: does `standingRating` compute a published advisor standing band from observable behavior?

## What works

- `src/farmbench/engine/advisories.ts#standingRating` returns `{standing, cashCents, debtCents, operatingLineCents}` with a closed `StandingBand = 'good' | 'watch' | 'poor'`: poor when cash < −200,000 or debt > operating line, watch when cash < 0 or any debt, else good (source-verified, lines 36–52).
- It is a pure function over three persisted finance scalars, and its two live callers are `src/farmbench/tools/registry/info-advice.ts` (line 379) and `src/farmbench/tools/registry/observe.ts` (`get_standing`, line 1423).

## What is broken or missing

- The band describes the **farm's own** credit posture, not an advisor's trustworthiness. The prompt/lens speaks of "advisor standing", but no per-advisor standing record exists; advice-source quality is the static catalog `accuracy`/`bias` (F2).

## Evidence

- Source-verified: `advisories.ts` lines 9–52; `info-advice.ts` line 379; `observe.ts` line 1423.
