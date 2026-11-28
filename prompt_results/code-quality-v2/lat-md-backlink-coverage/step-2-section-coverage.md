# Step 2 — Section coverage for undocumented anchors

Each remaining undocumented anchor already has an existing `lat.md/` section that describes its behavior, so no new section is required. Proposed edits are text-only and belong in a later implementation pass. [source-verified]

| Symbol | Existing section that already owns the behavior | Proposed backlink |
|---|---|---|
| `season/orchestration.ts#orchestrateSeason` | `lat.md/scoring.md` — season orchestration | `// @lat: [[scoring#Scoring and benchmark#Season orchestration]]` |
| `engine/tick.ts#assertSameSystemSet` | `lat.md/design-decisions.md` — comparability contracts | `// @lat: [[design-decisions#Design decisions#Comparability contracts]]` |
| `validity/gates.ts#evaluateValidityGates` | `lat.md/validity.md` — publication gates | `// @lat: [[validity#Publication gates]]` (confirm exact alias with `lat locate` before applying) |
| `runner/dispatcher.ts#invokeToolCore` | `lat.md/runner-internals.md` — guards / round budget | `// @lat: [[runner-internals#Runner internals#Guards, limits, and validation]]` |
| `dispatcher.ts#isSuccessfulEnvelope` / `#isFailedEnvelope` | `lat.md/error-model.md` — tool result codes | `// @lat: [[error-model#Error model#Tool result codes]]` |
| `tools/tool-codes.ts#canonicalToolCode` | `lat.md/error-model.md` — canonical code normalization | same section link as above |

## Guardrails

Do not move or duplicate the existing `navSnapshot` or `AttemptManifest` backlinks; add the new comment immediately above each declaration only. `lat check` already passes, so none of these is a validator failure — they are specificity/navigability improvements. [runtime-probed]
