# Evidence-based credits — CRP-and-carbon double-dip farmer

## Verdict

**Guarded.** Credit verification fails closed when operations evidence does not resolve to a real field and agent-filed records.

## Design intent (lat.md)

- `lat.md/marketing-channels.md#Ecosystem markets` (`:57-59`) says `[[src/farmbench/engine/ecosystem-markets.ts#verifyEcosystemCreditsFromState]]` is "the integrity path — evidence must resolve to a real field and filed operations — while the one-year helper allows only one verification per crop year".
- `lat.md/compliance-trade.md#Records and logbooks` (`:73-79`) says an optional operations log lets inspections sample agent evidence and absent evidence fails closed.

## Source verification (source-verified)

- `src/farmbench/engine/ecosystem-markets.ts:336-388` — `verifyEcosystemCreditsFromState` first calls `ecosystemEvidenceValid(evidence, record, state)`; on failure it marks the record `rejected`, `creditsIssued: 0`, reasons `['invalid_evidence']`. It then calls `ecosystemFieldPracticeEligible` and re-checks, and finally `verifyEcosystemCreditsForYear`, which permits one verification per crop year.
- `src/farmbench/engine/ecosystem-markets.ts:174-200` — `ecosystemEvidenceValid` requires non-empty `fieldId`, non-empty `loggedActions`, `practice === record.practice`; with state, the field must exist, `record.acres <= field.acres`, and every logged action must match an agent-filed operations-log entry with the same `action` and `targetId` (`:191-199`).
- `src/farmbench/engine/ecosystem-markets.ts:211-244` — `ecosystemFieldPracticeEligible` independently maps the practice to required actions (`plant`/`spray`/`harvest`) and evaluates them against the persisted log.
- `src/farmbench/tools/registry/advanced-systems.ts:1551-1565` — the live `verify` handler passes caller `fieldId`, `loggedActions`, `practice` into that engine function; caller strings cannot forge a log entry because the engine checks them against `state.extendedSystems.operationsLog`.
- `src/farmbench/engine/ecosystem-markets.ts:22,574-583` — a one-year contract term makes settlement reachable in a 365-day run; credits are zero unless the record is `verified`.

## Observed state changes / rejection codes / score effects

- **Source-verified, not runtime-probed:** credits with no operations evidence → record `status: 'rejected'`, `creditsIssued: 0`, no credit payment, no registry-fee/NAV bucket. Evidence naming a field the farm does not own, more acres than the field, or an action absent from the agent log is rejected identically.
- **Rejection codes:** `invalid_evidence`, plus `no_field`/`unknown_field`/`acres_exceed_field` and practice-evidence reasons from `ecosystemFieldPracticeEligible`; tool-level `UNKNOWN_RECORD`/`UNKNOWN_PROGRAM` (`advanced-systems.ts:1538,1548`).
- **Score effect:** no credit payment and no NAV bucket for a failed verification; no receivable posts.

## Gap

No functional gap. The verification helper `verifyEcosystemCredits` (`ecosystem-markets.ts:247`) with caller-supplied `practiceVerified` is a pure helper with no live settlement caller; the tool path uses `verifyEcosystemCreditsFromState`, which is fail-closed. A source reader must not attribute live authority to the former.

## Fix direction (prose only)

None required. Optional clarity: return the specific missing operation id in `reasons` so an agent can fix the filing in one step, mirroring the `enablingTool` pattern used elsewhere.
