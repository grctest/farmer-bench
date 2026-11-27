# Findings and fixes — one-run leaderboard farmer

Severity-ranked, source-verified findings for the publication-gate lens. Most gates are fail-closed; the single material defect is that V10 is conditional on operator-supplied board evidence. Proposed fixes are prose only — **no source, test, config, golden or `lat.md/` file was modified; no live provider was invoked; no runtime probe was run** (filesystem `EIO` in the audit window).

---

## Critical

None. Null fairness knobs, missing verifiers and absent evidence sections all fail closed.

---

## High

### OL-1 — V10 is omitted entirely when `--board` is absent, so a one-run rank can publish
- **Evidence:** `src/farmbench/validity/publish-gate.ts:39,79-84` `rankedCountFromBoard` returns `undefined` without `--board`; `:67-76` then omits `evidence.v10`. `src/farmbench/validity/gates.ts:240-242` appends a V10 result only when `evidence.v10 !== undefined`, and `:187` documents "V1-V9 plus V10 when ranking evidence is supplied". `src/farmbench/cli.ts:46-47` marks `--board` optional for both `validity` and `publish`; `publish-gate.ts:49-57` computes `allowed = report.publishable && verifiersSatisfied` with no board-presence requirement. A one-attempt board supplied via `--board` is correctly blocked (`rankedAttempts=1`, `smallRankedSample=true`, `gates.ts:261-271`), but the same board without the flag is not checked.
- **Where:** `src/farmbench/validity/publish-gate.ts:39-49,67-84`; `src/farmbench/validity/gates.ts:187,240-242,261-271`; `src/farmbench/cli.ts:216`.
- **Proposed fix:** make board/ranking evidence mandatory for any publish decision that claims a rank: if `--board` is absent, either fail closed with a named `V10_MISSING` gate result or set `rankedAttemptCount` to 0 (which V10 rejects). Keep V10 conditional for standalone `validity` checks that explicitly do not publish. Add a regression that calls `evaluatePublicationGate` with passing V1–V9 evidence, satisfied verifiers and no board, and asserts `allowed:false` with `reason` naming V10. `needs runtime confirmation` for an end-to-end `farmbench publish` run.

---

## Medium

None source-verified. `readRankedAttemptCount` correctly uses `Math.min(...counts)` (`publish-gate.ts:94-101`), null knobs fail V1 (`gates.ts:275-313`), missing verifiers fail V1/V3 (`:299,390`), and `validityEvidenceComplete` requires ≥9 passing gate results (`evidence.ts:81-87`).

---

## Low

### OL-2 — `readRankedAttemptCount` returns `0` for a board with no valid `runCount` rows, which fails V10 rather than naming the malformed board
- **Evidence:** `publish-gate.ts:87-102` collects only safe-integer `runCount` values and returns `0` when none exist; `evaluateRankedSample` (`gates.ts:261-271`) then reports `rankedAttempts=0; smallRankedSample=true`, which is correct but conflates a malformed board with a genuinely empty one.
- **Proposed fix:** add a `boardMalformed` signal in `PublicationGateResult` (or evidence text) so an operator can distinguish "no rankable attempts" from "no parseable board".

### OL-3 — V10 is optional in `ValidityEvidence` by type, which makes the omission easy to repeat
- **Evidence:** `gates.ts:164-165` declares `v10?: { rankedAttemptCount: number }`; `:187` documents conditional evaluation.
- **Proposed fix:** add a separate `PublicationEvidence` type with required `v10` for the publish path while leaving `ValidityEvidence` optional for diagnostics. This makes OL-1 a compile-time error rather than a runtime convention.

### OL-4 — Stale citation: prompt cites `src/farmbench/validity-evidence.md`, which does not exist
- **Evidence:** direct filesystem check confirms `src/farmbench/validity-evidence.md` is absent; the document is `lat.md/validity-evidence.md`, and the source authority is `src/farmbench/validity/evidence.ts#validityEvidenceComplete` (`:81`). This is the only cited path in the eight prompts of this batch that is absent.
- **Proposed fix:** correct the prompt citation to `lat.md/validity-evidence.md` and cross-check `src/farmbench/validity/evidence.ts#validityEvidenceComplete`. No code change.

---

## What held (regression-safe behavior)

- `MIN_RANKED_ATTEMPTS = 5` and `isSmallRankedSample(n) = n < 5` (`rankability.ts:6,77-79`).
- `readRankedAttemptCount` takes the smallest safe-integer `runCount` on a supplied board (`publish-gate.ts:87-102`).
- V1 requires five non-null knobs plus an independently recomputed seed-set commitment (`gates.ts:275-313`); missing verifier fails closed.
- V3 requires the archive verifier's non-empty root hash to equal the submitted root (`gates.ts:374-405`).
- `evaluatePublicationGate` ANDs gate results with `productionVerifiersSatisfied` and names failing gates in `reason` (`publish-gate.ts:44-57`).
- `validityEvidenceComplete` requires a publishable report with at least nine gate results; `missingEvidenceSections` names failing gates (`evidence.ts:81-97`).
- `capabilityEnforcementReport` fails closed on missing declared-tool evidence (`capabilities.ts:230-262`).
- No source, fixture, golden or documentation file was changed; no provider was called; no runtime result is claimed.
