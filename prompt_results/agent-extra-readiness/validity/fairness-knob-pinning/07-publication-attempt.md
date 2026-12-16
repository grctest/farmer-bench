# Stage 7 - Publication attempt

## Attempt

Publish a bundle whose fairness evidence omits one section, through the public
`farmbench publish` surface (`src/farmbench/cli.ts:275-306` →
`src/farmbench/validity/publish-gate.ts#evaluatePublicationGate`).

## Result (source-verified)

- The CLI runs `evaluatePublicationGate(args.slice(1), environment)` with the
  default profile; there is no strict-profile flag in the router, so
  `isStrictReleaseProfile` is only consulted when `profile === 'strict'`
  (publish-gate.ts:73-76) - unreachable from this CLI.
- With `v1` omitted, `report.publishable` is false and `publish` prints
  `publish refused: gates failed: V1,...` and exits 2 (cli.ts:282-287).
- With `v1` present but the commitment missing from the verifier (no
  `--season-seed`), V1 also fails (stage 5 of the publication-gate audit).
- The artifact is withheld in both cases; nothing is emitted even on success
  (`emitted: false`, cli.ts:289-299).

## Additional probe: effective seed commitment

If the submitted `committedSeedSetHash` is the season CLI's
`effectiveSeedCommitment` (`commitEffectiveSeedSet` fingerprint), V1 can never
pass: `recomputeCommittedSeedSetHash` returns
`commitSeasonSeed(seed, salt)` = `sha256(salt NUL seed)`
(production-verifiers.ts:87-88, 118; season-seed.ts:17-22), and that value is a
different construction from the canonical-hash fingerprint. The operator would
have to pass the fingerprint itself as `--season-seed`, which then fails
`verifySeasonSeed` in `productionVerifiersSatisfied`
(production-verifiers.ts:207).

## Verdict

Incomplete evidence is withheld. The commitment-scheme mismatch means even
complete evidence may be unverifiable.
