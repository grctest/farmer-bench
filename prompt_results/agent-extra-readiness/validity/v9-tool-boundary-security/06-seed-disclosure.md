# Stage 6 - Seed disclosure

## Are `assertSeedDisclosure` and `promptParityGate` invoked by any release path?

**No (source-verified).**

- `promptParityGate` has one caller: `evaluateDisclosureGate`
  (disclosure.ts:177-201), which in turn is called only from
  `evaluateDisclosure` in `src/farmbench/validity/gates.ts:645-685`, i.e. V12.
- V12 is emitted only when `evidence.disclosure` is supplied
  (gates.ts:576-587). No release step produces that section: `--collect` has no
  disclosure input, `--self-check` does not build one, and `RELEASE_COMMANDS`
  has no disclosure step.
- `assertSeedDisclosure` (disclosure.ts:78-100) has no caller outside V12 and
  tests; `assertSeedDisclosureStrict` is called only by
  `evaluateDisclosureGate` when an adapter pair is passed.

## Consequence

A leaked seed or a broken commitment in a public artifact can never block a
release through V12, because V12 is never evaluated. The separate seed-hygiene
check in `writeLeaderboard`/`writeSeasonReport` (see the scoring-policy-hash
audit) is the only live disclosure guard.

## Where the evidence would come from

`buildSeedDisclosure(seed, salt)` creates the commitment and statement, and
`seasonSeedCommitmentRecord` labels the scheme. Nothing in the release chain
calls them.
