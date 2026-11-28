# Findings and fixes — one-run leaderboard farmer (re-run 2026-11-28)

Ranked by severity. Evidence: `S` source-verified, `R` runtime-probed, `A` committed-artifact. No source, test, config, golden, prompt or `lat.md/` file changed; no live provider invoked.

## Open findings

### F-1 — LOW — malformed board is conflated with an empty board (`S`)

`readRankedAttemptCount` collects only safe-integer `runCount` values and returns `0` when none exist (`validity/publish-gate.ts:96-110`). V10 correctly fails, but the publication result cannot distinguish "no rankable attempts" from "no parseable board".
**Fix:** add a `boardMalformed` signal to `PublicationGateResult` (or evidence text) so an operator can tell the two apart.

### F-2 — LOW — `ValidityEvidence.v10` remains optional by type (`S`)

`validity/gates.ts:167` declares `v10?: { rankedAttemptCount: number }` and `:189` still documents "plus V10 when ranking evidence is supplied". The publish path now always injects v10 (`publish-gate.ts:76-85`), so the type/docstring can invite a future omission.
**Fix:** add a separate `PublicationEvidence` type with required `v10` for the publish path, leaving `ValidityEvidence` optional for standalone diagnostics; update the docstring.

### F-3 — LOW — stale prompt citation `src/farmbench/validity-evidence.md` (`S`)

That path does not exist; the document is `lat.md/validity-evidence.md` and the source authority is `src/farmbench/validity/evidence.ts#validityEvidenceComplete`. It is the only absent cited path in this batch's eight prompts.
**Fix:** correct the prompt citation and cross-check the source helper. No code change.

## Now-fixed (prior findings resolved in current source)

- **OL-1 (High) V10 omitted when `--board` absent — FIXED.** `evidenceFromInput` now always injects `v10: { rankedAttemptCount: rankedAttemptCount ?? 0 }` (`validity/publish-gate.ts:76-85`), so a missing board fails closed with 0 attempts instead of silently skipping V10. Verified `S`.

## Regression-safe behaviour confirmed

- `MIN_RANKED_ATTEMPTS = 5`; `isSmallRankedSample(4)=true`, `(5)=false` `S`,`R`.
- Smallest safe-integer `runCount` governs V10 `S`.
- V1 requires five non-null knobs plus a recomputed seed-set commitment; missing verifiers fail closed `S`.
- `evaluatePublicationGate` ANDs gates, verifiers and evidence completeness, naming failing gates `S`.
- `validityEvidenceComplete` requires ≥9 gate results; `capabilityEnforcementReport` fails closed `S`.
