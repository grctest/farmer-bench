# Stage 6 — Scope limits (full working age, no invented exemptions)

**Stage verdict: Fully functional.** The full-working-age assumption is implemented as a closed three-id filing authority with no age input and no caller-controllable child-labour duty. It does not hide the minimum-wage, guest-worker or pesticide-applicator obligations: all three appear in the tool schema, the engine requirement table, the status readout and the observation deadline list. No caller can invent an age-gated exemption or a fourth filing id.

**Basis:** standard ruleset, default opening scenario, 365-day horizon; runtime not re-probed.

## Evidence matrix

| Claim | Source symbol / line | Evidence class | Status |
|---|---|---|---|
| Closed filing ids: `minimum_wage_report`, `guest_worker_plan`, `pesticide_applicator_filing` | `engine/labour-compliance.ts#LABOUR_FILING_IDS` (20–24) | source-verified | pass |
| `isLabourFilingId` rejects every other id with `VALIDATION_ERROR` | `labour-compliance.ts#isLabourFilingId` (128–130); `tools/registry/compliance.ts` (939–941) | source-verified | pass |
| Full-working-age rationale is in engine and doc | `labour-compliance.ts` (14–19); `lat.md/compliance-trade.md` (83); `tools/registry/compliance.ts` (935) | source-verified | pass |
| No child-labour duty or age-gated exemption exists in the engine/tool surface | grep of `labour-compliance.ts` and `compliance.ts`: no age input or child-labour id | source-verified | pass |
| All three obligations remain visible on status and deadlines | `compliance.ts#get_labour_compliance_status` (1004, 1019–1033); `observe-alerts.ts` (894–912) | source-verified | pass |
| Pesticide-applicator record is a real priced obligation (day 90 / 2,000 / 60,000) | `LABOUR_FILING_REQUIREMENTS` (67–73) | source-verified | pass |
| `file_labour_compliance` provider schema admits only `action` + filing-id aliases | `input-schema-fallbacks.json#tools.file_labour_compliance` | source-verified | pass |
| No caller-supplied `filedDay` reaches the engine (clock-derived) | `compliance.ts` (942), `fileLabourFiling` (302) | source-verified | pass |

## Complete trace

**Public tool / action + exact schema.** `file_labour_compliance` (stage 2) with `filingId`/`filing_id` only; `get_labour_compliance_status` (stage 1) with `action` only. Source-verified.

**Registration and availability predicate.** As in stages 1–2; no alternate or placeholder filing tool exists. Source-verified.

**Handler.** `isLabourFilingId` is the single admission gate before `fileLabourFiling`; unknown ids return `VALIDATION_ERROR` with the unchanged state. Source-verified.

**Engine mutation.** Filing records keyed by `(filingId, yearIndex)`; no age field is stored or consulted. Source-verified.

**Scheduler / Night caller.** `advanceLabourComplianceNight` iterates the same published `LABOUR_FILING_REQUIREMENTS`, so a caller cannot add an obligation by passing an id. Source-verified.

**Persisted state and invariants.** `LabourFilingRecord.filingId` validated against `isLabourFilingId` in `invariants-extra.ts` (416–427). Source-verified.

**Observation / alert.** One deadline row per published requirement; no child-labour deadline is emitted. Source-verified.

**Ledger / NAV settlement.** Only published requirements can produce `fines`/`cash` postings; no age-exempt path mints or suppresses a charge. Source-verified.

**Exact source symbols (index).** `engine/labour-compliance.ts#LABOUR_FILING_IDS#isLabourFilingId#LABOUR_FILING_REQUIREMENTS`; `tools/registry/compliance.ts#complianceToolEntries`; `engine/observe-alerts.ts#deadlineObservation`; `engine/state/invariants-extra.ts`.

**Evidence class:** **source-verified**.
