# Evidence parity

**Docs:** `lat.md/validity-evidence.md#Coverage and methodology`, `lat.md/remediation-state.md#Publication and validity`. **Source:** `validity/evidence.ts#validityEvidenceComplete:90`, `validity/gates.ts:167,189`, `validity/publish-gate.ts:51-54`. Evidence `S`.

## Intended behaviour

Published evidence must match the recomputed gates exactly and include a minimum gate set.

## Verified path

| Lever | Observed | Class |
| --- | --- | --- |
| Completeness check | `validityEvidenceComplete` requires a publishable report with ≥9 gate results (`evidence.ts:90-95`) `S` | guarded |
| Dropped evidence section | `missingEvidenceSections` names failing gates (`evidence.ts:97+`) `S` | guarded |
| Publication uses it | `evaluatePublicationGate` ANDs `evidenceComplete` into `allowed` (`publish-gate.ts:51-55`) `S` | guarded |
| Type-level optionality | `ValidityEvidence.v10` is still optional (`gates.ts:167`) and the docstring still says "plus V10 when ranking evidence is supplied" (`:189`) — **F-2 (Low)** | note |
| Citation | Prompt cites `src/farmbench/validity-evidence.md`, which does not exist; authority is `lat.md/validity-evidence.md` + `validity/evidence.ts` — **F-3 (Low)** | note |

## Verdict

**HELD** on runtime enforcement; two Low findings F-2 and F-3.
