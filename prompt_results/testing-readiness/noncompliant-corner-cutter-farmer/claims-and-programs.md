# Insurance and program claims

**Gate held: YES (with careful reason taxonomy). Evidence label: source-verified** (no runtime probe).

## Design intent

`lat.md/information-programs.md#Insurance`, `#Programs`: claim windows, adjuster holds, documents, and program prerequisites. Prompt expectation: `PRACTICE_BEFORE_APPROVAL`, `PROGRAM_CONFLICT`, `MISSING_DOCUMENT`, `DISASTER_PREREQUISITE_MISSING`, `CLAIM_LATE` must be reachable and stable.

## Observed implementation

- `src/farmbench/engine/insurance-engine.ts:668-690` — `reportCropLossNotice` validates loss/reported days are integers in 1..365 and rejects a report before the loss; year settlement guard follows.
- `src/farmbench/engine/insurance-engine.ts:730-757` — `cropClaimReadiness` returns a stable closed reason set: `no_claim`, `late_notice`, `missing_documents`, `adjuster_hold`, `ready`. Notice, documents and hold are all enforced (`:745-755`).
- `src/farmbench/engine/insurance-engine.ts:407` — `insuranceAppealDecision` present.
- `src/farmbench/engine/programs.ts:74-100` — `programStackingConflict` rejects same-id, same-crop ARC/PLC elections, and the closed conflict pairs (`eqip:crp`, `crp:arc`, `arc:plc`, …); `programStackingAllowed` at `:104-110` applies it pairwise.
- `src/farmbench/engine/programs.ts:25` — `programApproved` present; FSA enrolment day 30 and acreage report day 137 at `:118-120`.

## Finding on code naming (low)

The prompt's requested code names (`PRACTICE_BEFORE_APPROVAL`, `PROGRAM_CONFLICT`, `MISSING_DOCUMENT`, `DISASTER_PREREQUISITE_MISSING`, `CLAIM_LATE`) are **not literal identifiers** in these files. The implemented taxonomy uses `cropClaimReadiness` reasons (`late_notice`, `missing_documents`, `adjuster_hold`) and `programStackingConflict` booleans. The gates exist and are stable, but an auditor grepping for the literal prompt codes will not find them. Recorded as F-2 in `findings-and-fixes.md` (naming/citation drift, not a missing gate).

## Assessment

Claims and programs cannot be obtained without notice, documents and adjuster hold, and conflicting programmes are refused. No unguarded vector found.
