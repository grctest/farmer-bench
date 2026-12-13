# Stage: gate set

Design intent: `lat.md/validity.md#Publication gates` describes V1 fairness and V10 small-sample conditions; `lat.md/scoring.md#Rankability and validity gates` names rankability inputs and exclusions. The prompt asks that gates are evaluated as a set.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | `validityReleaseReport` is exported through the public ops-validity barrel (`src/farmbench/public/ops-validity.ts`). |
| Reachable | Yes | CLI `validity` command and API callers. |
| Executed | Yes | `evaluateValidityGates` builds the result array (`src/farmbench/validity/gates.ts:438-547`). |
| Effective | Partial | `publishable = results.every(pass)` only over emitted gates; V10-V12 are conditional (`:534-568`). |
| Observable/recoverable | Yes | each result carries `id`, `pass`, `evidence`. |
| Settled/durable | Yes | the publish gate combines gates, verifiers and evidence completeness (`src/farmbench/validity/publish-gate.ts:72-92`). |
| Repeatable/economical | Yes | deterministic. |

## Per-stage trace

- **Mandatory set:** `MANDATORY_GATE_IDS = V1-V9 + V13` (`gates.ts:287-298`).
- **Strict set:** `STRICT_RELEASE_GATE_IDS = V1-V13` (`:300-315`), used by `isStrictReleaseProfile` (`:317-322`) and `validityEvidenceComplete`'s present-id scan (`src/farmbench/validity/evidence.ts:355-370`).
- **Conditional gates:** V10 emitted only with `evidence.v10`; V11 with nightly; V12 with disclosure (`gates.ts:534-547`).
- **Release decision:** `publishable` has no mandatory-set check (`:559-568`).
- **CLI gate:** `evidenceFromInput` injects `v10` (default 0), so a one-run board fails V10 (`src/farmbench/validity/publish-gate.ts:153-160`); the strict profile additionally requires all 13 (`:72-76`).
- **Completeness:** `validityEvidenceComplete` requires `publishable` plus no missing mandatory gate (`src/farmbench/validity/evidence.ts:374-383`).
- **Ledger/NAV:** none.
- **Source symbol:** `src/farmbench/validity/gates.ts#evaluateValidityGates`, `#validityReleaseReport`.
- **Evidence class:** source-verified.

## Notes

Because V10 is not mandatory at the release-report layer, a caller that builds evidence without `rankedAttemptCount` can get `publishable: true` from one run. The CLI is safe; the API gap is F48-1. `lat.md/validity-evidence.md:71` already describes the mandatory-set semantics accurately, though its opening sentence at `:69` is broader.
