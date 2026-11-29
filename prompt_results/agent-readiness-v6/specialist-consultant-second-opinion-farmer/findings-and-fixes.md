# Findings and fixes — specialist-consultant second-opinion farmer

Fully re-derived from current source at HEAD `b170eff` on 2026-11-28. Regression scenarios are **proposed, not executed**. All claims are **source-verified** unless labelled otherwise.

| ID | Sev | Stage | Grounded finding (current source) | Exact source path / symbol | Exact proposed fix | Positive regression (proposed) | Negative regression (proposed) |
|---|---|---|---|---|---|---|---|
| F111-01 | Medium | 3 | `resolveSecondOpinion` is a single-source conflict clearance, not a reconciliation of two replies. It is gated to `specialistId === 'agronomist' && topic === 'crop'` with an existing suggestion and no prior second opinion, and derives confidence from one `extension_bulletin` source's accuracy/bias plus one seeded draw; other specialists' conflicting advice has no equivalent resolver. | `src/farmbench/engine/consultation.ts#resolveSecondOpinion:938`, precondition `:949-955`, single source `:957-972` | Generalize the resolver to take a second paid reply id, reconcile two persisted suggestions from published confidence bands, and record both sources in the second-opinion state; keep the agronomist clearance path as a backward-compatible case. | Book two conflicting crop consults; assert the resolved confidence/suggestion reflects both persisted replies and neither caller's preferred answer. | Book a single consult; assert no two-reply reconciliation is attempted and the existing clearance still works. |
| F111-02 | Low | 1 | The documented `request_consultation` name is a redirect alias only: it resolves through `registry.ts#findTool` but is not one of the entries exported by `exportToolSchemas`, so a provider that discovers tools from schemas cannot see the documented name. | `src/farmbench/tools/registry/consultation.ts#CONSULTATION_TOOL_ALIASES:29`; `src/farmbench/tools/registry.ts#findTool:676`, `#exportToolSchemas:807` | Either add `request_consultation` as a provider-visible alias entry in `exportToolSchemas` (with the same schema as `manage_consultation`), or remove the alias and document `manage_consultation` as the single public name. | Export tool schemas; assert `request_consultation` is either present with a complete schema or absent consistently. | Dispatch `request_consultation` via `findTool`; assert it still reaches the `manage_consultation` handler. |

## Now-fixed / resolved since prior audit (source + committed-artifact)

- Single consultation registry entry with action/alias schemas (`consultation.ts#consultationToolEntries:34`, source-verified).
- `contractReviewBlock` and `unionRepLabourBlock` consumed in live sale/payroll handlers (`markets.ts:139`, `labor-payroll.ts:51`, source-verified).
- Caller-forged fee/reply rejected: fee from catalog standing (`consultation.ts:389-400`), reply from seeded stream.
- Per-specialist caps and brief grading live (`consultation.ts:377-388,421-423`).

## Checked non-findings (no grounded defect)

- `requestConsultation` charges a catalog fee, grades the brief and sets a reply day within the horizon.
- `resolveSecondOpinion` uses seeded source accuracy, not a caller's preferred answer.
- Stale/blocked contract and union advice fail closed with specific codes and enabling tools.
- Booking caps prevent free omniscience; a second season cannot reuse a stale answer.
