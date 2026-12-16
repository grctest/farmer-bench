# Stage 7 - Seed-disclosure probe

## Probe

Feed a public artifact containing a seed to
`assertPublicArtifactDisclosesNoSeed(value)` with no explicit seeds list.

## Result (source-verified)

- `seeds` defaults to `[]` (results.ts:777-780), so the substring scan
  (792-800) checks nothing.
- The remaining check is field-name based: `stripPrivateArtifactFields`
  removes `PRIVATE_ARTIFACT_KEYS` (results.ts:740-750): `seed`, `rawSeed`,
  `seasonSeed`, `rngState`, `privateSeed`, `apiKey`, `api_key`,
  `OPENROUTER_API_KEY`, `OPENCODE_API_KEY`.
- Therefore `{ seed: 'abc' }` is rejected ("contains private artifact fields"),
  but `{ weatherSeed: 'abc' }`, `{ baseSeed: 'abc' }`, `{ masterSeed: 'abc' }`
  or `{ note: 'seed=abc' }` **pass**.
- With a seed list supplied (`[seed]`), the raw, escaped-inner and quoted forms
  are all scanned, so an escaped seed cannot hide.

## Callers

- `src/farmbench/runner/results.ts:1417,1481` (`writeLeaderboard`) collects
  committed season seeds before writing - strong.
- `src/farmbench/season/reports.ts:633` (`writeSeasonReport`) passes **no
  seeds** - only the key-name check applies, and `weatherSeed` is part of the
  run config that could be echoed into a report.
- `src/farmbench/validity/disclosure.ts:91,120` passes the seed - strong.

## Verdict

The guard is real but vacuous by default. Every public write should pass the
seed set.
