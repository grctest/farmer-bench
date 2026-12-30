# Stage 2 — Record creation

## Scope

Call `recordChainAudit`; is it exposed and does it mutate a durable record?

## Exposure

- Tool: `record_chain_audit`, registered at `src/farmbench/tools/registry/foundation.ts:262`
  (no phase gate, exposed in Morning/Afternoon/Evening; probe `TOOLS` confirms
  `exposed: true`).
- Handler: `foundation.ts#invokeFoundationTool` (`~1274–1342`) validates the
  `dutyId` against `allDuties()`, validates `chainId` against the chain that
  owns the duty, validates `evidenceTool` against `duty.toolNames`, then calls
  `recordChainAudit(state, ...)`.
- Engine: `src/farmbench/engine/chain-audit.ts#recordChainAudit` (line 165)
  writes a `ChainAuditRecordState` row into `state.chainAudit.records`
  (bounded by `MAX_CHAIN_AUDIT_RECORDS`) and `state.chainAudit.lastAuditDay`.

## State-derived evidence contract

`chain-audit.ts#dutyEvidenceFor` (line 107) accepts evidence from:

1. a completed work order whose `operation` equals the duty id or is one of the
   duty's `toolNames`; or
2. for `value-added/cleanout`, `valueAddedProductionEvidence` (a live batch with
   source-lot lineage).

`recordChainAudit` downgrades `complete` to `missing` when `dutyEvidenceFor` is
false, and returns the state unchanged when an `evidenceTool` is supplied that is
not in `duty.toolNames`.

## Fixed-seed evidence (`--seed 1`)

Probe `run/probe-chain-audit-loop.ts`:

- `AUDIT_NO_EVIDENCE`: `record_chain_audit {crop-season, plant, complete}` with
  no completed work order → `code: OK`, response top-level `status: "complete"`,
  **stored `record.status: "missing"`**, `recordsAfter: 1`.
- A completed `plant` work order added to state → same call stores
  `record.status: "complete"` (`AUDIT_WITH_EVIDENCE`).
- Invalid duty id / wrong `evidenceTool` → `VALIDATION_ERROR`.
- `get_chain_audit` before/after confirms the record persists: summary moves
  from `complete:0, missing:31` to `complete:1, missing:30`; `lastAuditDay: 1`.
- `ENGINE_NOOP_EVIDENCE_TOOL`: calling the engine seam with the `livestock-herd/records`
  call site's arguments (`evidenceTool: 'manage_livestock'`) returns the same
  state (`sameState: true`) because `manage_livestock` is not in that duty's
  `toolNames` (`['get_document','file_report']`).
- `AUDIT_VA_LABEL`: `value-added/label` claimed complete with
  `evidenceTool: 'file_log_entry'` stores `missing` — there is no work-order
  operation or special evidence for it.

## Verdict

**Exposure and durable mutation work; evidence handling has two defects.**

- The record is real: appended to `state.chainAudit.records`, visible through
  `get_chain_audit` / `get_lifecycle_duties`, and rejected for unknown duties.
- The tool response echoes the caller's `status` at top level even when the
  engine downgraded the stored record. An agent reading `data.status` will
  believe it recorded a complete duty that is actually `missing`.
- Several in-engine callers (`registry-livestock-followups.ts` for
  `livestock-herd/records` and `breed`; `registry-apiary-harvest.ts` for
  `apiary-season/harvest-sell`) pass evidence tools that either silently no-op
  the audit record or store `missing`, even when the underlying work was done.

See findings F5 and F6 in [findings-and-fixes.md](findings-and-fixes.md).

