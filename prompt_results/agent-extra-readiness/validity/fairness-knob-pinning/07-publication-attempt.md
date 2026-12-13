# Stage 7 - Publication attempt

Try to publish incomplete fairness evidence through the public tool surface; is it withheld?

## Intended contract

`lat.md/validity.md#Publication and validity`: `evaluatePublicationGate` refuses to publish without verifiers, and missing or null verifier results fail V1 closed.

## What works

- `farmbench publish <evidence.json>` routes to `evaluatePublicationGate` (`src/farmbench/cli.ts:273-307`). A V1 failure makes `allowed` false and the command prints "publish refused" and exits 2; `farmbench validity` exits 1.
- Without `--season-seed`/`FARMBENCH_SEASON_SEED` the seed commitment is null (`src/farmbench/validity/production-verifiers.ts:68-74`), so V1 fails even if the evidence claims a matching hash.
- Without `--rules-hash`/`FARMBENCH_RULES_HASH` the rules recomputation is null, so V1 fails (`production-verifiers.ts:78-81,106`).
- Missing V1 evidence section fails (`gates.ts:469-481`).

## What is broken or missing for an agent

1. **Approval emits nothing.** Even on success the CLI returns `emitted: false` with a dry-run note (`cli.ts:287-299`), so the "publication attempt" has no artifact. `lat.md/cli-and-operations.md:15` documents this, but an agent cannot actually publish.
2. **The strict profile is unreachable**, so V11/V12 can be absent from a successful publication (`publish-gate.ts:47-51,72-75`; no `--strict` in `cli.ts:20-67`).
3. **Fairness evidence is not assembled by any command.** There is no CLI/script path that builds V1 from a season; the operator must hand-write it (stage 3).
4. **Refusal reason does not name the verifier.** When gates pass but `productionVerifiersSatisfied` fails, the reason is the generic "verifier results were null or mismatched" (`publish-gate.ts:86-87`); it does not say which verifier or model was at fault.

## How to fix

Implement a real publication artifact (or rename to `publish-check`), expose `--strict`, add a fairness evidence collector, and make the refusal reason name both the failing gate and the unsatisfied verifier.

## Evidence class

Source-verified. Runtime not re-probed.
