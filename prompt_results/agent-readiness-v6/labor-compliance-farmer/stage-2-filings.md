# Stage 2 — Filings

**Stage verdict: Partially functional.** `file_labour_compliance` is exposed, reachable, executed and settled with engine-owned dates and a closed filing-id authority. Annual uniqueness, record caps, immediate capped lateness pricing and non-destructive rejection all hold. The defect is economic: the later-filing path can double price against a Night charge, and the annual-liability preview can overstate the eventual charge (LC-4).

**Basis:** standard ruleset, default opening scenario, 365-day horizon; seed `42` historical lead only; runtime not re-probed.

## Evidence matrix

| Claim | Source symbol / line | Evidence class | Status |
|---|---|---|---|
| `file_labour_compliance` registered once, order 96, compliance domain, phase M/A/E | `tools/registry/compliance.ts#complianceToolEntries` (927–957) | source-verified | pass |
| Schema admits `filingId` and `filing_id`; handler resolves both | `input-schema-fallbacks.json#tools.file_labour_compliance`; `compliance.ts` (937–942), `engine/labour-compliance.ts#isLabourFilingId` (128–130) | source-verified | pass |
| Three published deadlines/caps: min-wage day 60 / 1,500 / 45,000; guest-worker day 120 / 2,000 / 50,000; applicator day 90 / 2,000 / 60,000 | `labour-compliance.ts#LABOUR_FILING_REQUIREMENTS` (52–74) | source-verified | pass |
| Filing date is engine clock, never caller-supplied; lateness `max(0, day - dueDay)` | `labour-compliance.ts#fileLabourFiling` (302), `compliance.ts` (942) | source-verified | pass |
| Annual uniqueness (`ALREADY_FILED`) and 30-record cap (`RECORD_CAP_EXCEEDED`); deterministic id `LABOURFILING-<year>-<filingId>` | `fileLabourFiling` (291–302, 342) | source-verified | pass |
| Immediate capped lateness penalty posted `fines`/`cash`; prior Night obligation credited so total ≤ cap | `fileLabourFiling` (303–340); `engine/compliance-system.ts#compliancePenaltyCents` (5–11) | source-verified | pass |
| Rejection is non-destructive: handler returns no state, tool returns unchanged state with a specific code | `fileLabourFiling` (288, 292, 300); `compliance.ts` (954) | source-verified | pass |
| Filings appear in `complianceRequirements` and in observation deadlines | `compliance.ts#complianceToolEntries` `get_nmp_status` (749); `observe-alerts.ts` (894–912) | source-verified | pass |
| Follow-up is previewed at filing but posted later, and the preview can overstate the charge | `fileLabourFiling` (315–320), `#labourFilingAnnualLiabilityCents` (254–265), `advanceLabourComplianceNight` (400–410) | source-verified | **LC-4** |
| No double charge in current Night order because labour runs before finance and claims the marker | `engine/systems.ts` (193–218); `labour-compliance.ts` (422–443); `finance/payroll-night.ts` (32–67) | source-verified | pass (fragile → LC-1) |

## Complete trace

**Public tool / action + exact schema.** `file_labour_compliance`, `action:'file_labour_compliance'`, order 96, phase `M/A/E`; provider schema keys `['action','filingId','filing_id']`; handler reads `stringArgAny(input,'filingId','filing_id')` then `isLabourFilingId`. Source-verified.

**Registration and availability predicate.** Single entry in `complianceToolEntries`; `TOOL_REGISTRY` sorts once and `TOOL_BY_NAME` throws on a duplicate name (908–917). `availableToolsForState` (1054–1088) admits it in M/A/E with no domain prerequisite; no placeholder/shadow registration found. Source-verified.

**Handler.** `tools/registry/compliance.ts` 936–955: validates the filing id, calls `fileLabourFiling(state, filingId, state.clock)`, and maps `ok` to `OK` with `penaltyCents`/`followUpCents`/`annualLiabilityCents`, or returns the engine code with unchanged state. Source-verified.

**Engine mutation.** `engine/labour-compliance.ts#fileLabourFiling` appends a `LabourFilingRecord` to `extendedSystems.labourCompliance.filings`, posts a `fines` debit / `cash` credit for `fullPenalty - priorCharged`, and refreshes `finance.cashCents` from `accountBalanceCents(ledger,'cash')`. Source-verified.

**Scheduler / Night caller.** Not required for a synchronous filing; the Night consumer of the resulting record is `labor-system.ts#runNightDomainPasses` (556) called at 628 and 1174. Source-verified.

**Persisted state and invariants.** `extendedSystems.labourCompliance.filings`; cap and shape validated by `engine/state/invariants-extra.ts` (408–427). `penalizedYears` is persisted but not separately validated; no corruption path found. Source-verified.

**Observation / alert.** `get_labour_compliance_status` publishes filings, deadlines and previews; `observe-alerts.ts#deadlineObservation` publishes a `labour_filing` deadline per unfiled requirement with `enablingTool:'file_labour_compliance'`; `LABOUR_FILING_OVERDUE`/`LABOUR_FILING_UNFILED` notices name the same tool. Source-verified.

**Ledger / NAV settlement.** Balanced `fines` (expense) debit / `cash` credit; cash feeds `finance.cashCents` and `engine/scoring.ts#scoreFarmRun` (1291) via `computeNav` (1032). Source-verified.

**Exact source symbols (index).** `tools/registry/compliance.ts#complianceToolEntries`; `engine/labour-compliance.ts#fileLabourFiling#isLabourFilingId#LABOUR_FILING_REQUIREMENTS#labourFilingAnnualLiabilityCents`; `engine/compliance-system.ts#compliancePenaltyCents`; `engine/ledger.ts#postLedgerEntry`; `engine/observe-alerts.ts#deadlineObservation`.

**Evidence class:** **source-verified** throughout; no runtime probe.
