# Stage 4 - Independent recompute

## `computeReferenceAttempts` callers (source-verified)

- `scripts/check-reference-year.ts:118` - full check path.
- `scripts/reference-year.ts` - the generator.
- `scripts/check-reference-year.ts:52-77` defines `boundedReferenceAttempts`,
  a near-duplicate of the same loop for the `--seeds N` partial mode.

No other caller exists. So it is the single source of recomputed reference
numbers for the full path, but the partial path re-implements the loop instead
of calling `computeReferenceAttempts` with a limit.

## Are the numbers derived from the seed and artifact, not copied?

**Yes for the truth side.** Each attempt is produced by
`runScriptedFarmYears(seed, years, 'dispatcher', undefined, {allFields:true})`
and every compared number (NAV, profit, hash, lots) is read from that result,
never from the artifact. The artifact supplies only the *recorded* side of each
comparison.

## Caveat

The recompute does not compare `baseSeed` or `runNumber` - the artifact stores
none - so a committed artifact produced from the same three seeds but a
different run configuration (e.g. a different ruleset flag) would be caught
only through the resulting numbers/hash, which is adequate.

## Fix trajectory

Have `boundedReferenceAttempts` call a parameterised
`computeReferenceAttempts(limit)` so there is exactly one recompute loop.
