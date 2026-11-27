# Stage 3 — Automated collection

Intent: which sections does `collectAutomatedValidityEvidence` generate, and which stay opt-in?

## Source trace (source-verified)

`evidence.ts#collectAutomatedValidityEvidence:114-142`:
- `collectDeterministicChecks = false` → `buildValidityEvidence(base)` only (`:123`).
- Otherwise fills `exploits` (`:131`), `dominance` (`:132`), `security` (`:133-140`) with `base.X ?? collector()` — so supplied values win.
- Tool boundary is *measured*: `declaredTools = providerVisibleTools()` names, `exposedTools = exportToolSchemas()` names (`:127-128`).
- V1–V5 and V8 are never generated; they remain opt-in through `base`.

## Evidence matrix

| Claim | Class | Evidence |
|---|---|---|
| Auto sections are V6/V7/V9 only | runtime-probed | `collectAutomatedValidityEvidence()` → keys `v6,v7,v9`. |
| Partial bundle stays incomplete | runtime-probed | `validityEvidenceComplete(auto)` false; `missingEvidenceSections(auto)` = V1,V2,V3,V4,V5,V8. |
| Skips fail closed | source-verified | `collectDeterministicChecks:false` returns `buildValidityEvidence(base)`, which omits V6/V7/V9 if absent → gates report them missing. |

## Works / broken
Auto-collection is correct and fail-closed. There is no agent-facing switch to run it from the dispatcher; it is reachable through `scripts/validity-gates.ts#runSelfCheck:209` and `#runCollection:364-369` only.

## Fix
Expose a `collect_validity_evidence` public tool that returns the collected object plus `missingEvidenceSections`, so an agent can drive the loop without shell access.
