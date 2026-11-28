# Evidence-based credits — CRP-and-carbon double-dip farmer

## Verdict

**Guarded.** Credit verification fails closed when operations evidence does not resolve to a real field and agent-filed records.

## Design intent (lat.md)

`lat.md/marketing-channels.md#Ecosystem markets` describes `[[src/farmbench/engine/ecosystem-markets.ts#verifyEcosystemCreditsFromState]]` as the integrity path — evidence must resolve to a real field and filed operations; `lat.md/compliance-trade.md` notes absent evidence fails closed.

## Current-source verification

- **source-verified** `ecosystem-markets.ts:336-388` — `verifyEcosystemCreditsFromState` first calls `ecosystemEvidenceValid`, rejects with `['invalid_evidence']`/`creditsIssued: 0`, then checks `ecosystemFieldPracticeEligible` and enforces one verification per crop year.
- **source-verified** `ecosystem-markets.ts:174-200` — evidence requires a non-empty `fieldId`, non-empty `loggedActions`, matching `practice`; with state, the field must exist, `record.acres <= field.acres`, and every action must match an agent-filed operations-log row (`:191-199`).
- **source-verified** `ecosystem-markets.ts:211-244` maps practice to required `plant`/`spray`/`harvest` actions against the persisted log; `tools/registry/advanced-systems.ts:1557` is the live tool caller, so caller strings cannot forge a log row.
- **source-verified (corrected claim):** the pure helper `verifyEcosystemCredits` (`:247-270`, caller-supplied `practiceVerified`) is *not* caller-less: it has one caller at `src/farmbench/runner/scripted.ts:1086` (deterministic reference driver, hard-coded `practiceVerified: true`). It has **no public-tool caller**; the prior "no live caller" wording was over-broad.

## Observed state changes / rejection codes / score effects

- **source-verified:** credits with no operations evidence → `status:'rejected'`, `creditsIssued:0`, no payment and no NAV bucket. Evidence naming an unowned field, excess acres or an absent log action is rejected identically.
- **Rejection codes:** `invalid_evidence`, plus field/practice reasons from `ecosystemFieldPracticeEligible`; tool-level `UNKNOWN_RECORD`/`UNKNOWN_PROGRAM`.
- **Score effect:** no credit payment, no receivable, no NAV bucket for a failed verification.

## Gap

No functional gap in the live tool path. The corrected point is documentation hygiene: the pure helper is used by the scripted driver only, and a reader must not attribute settlement authority to it.

## Fix direction (prose only)

None required. Optional: rename or comment the pure helper as advisory/scripted-only, and return the specific missing operation id in `reasons` so an agent can fix the filing in one step.

**Evidence: source-verified.**
