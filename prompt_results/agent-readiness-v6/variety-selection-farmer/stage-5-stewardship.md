# Stage 5 — Stewardship

**Stage verdict:** Partially functional. **Evidence class:** source-verified (current `src/` read). Runtime: **not re-probed** (no operator authorization for a dispatcher probe).

## Evidence matrix (prompt section-3 gate check)

| Gate | Status | Evidence | Label |
| --- | --- | --- | --- |
| Exposed | Partially functional | tools/registry/markets-specialty.ts#specialtyMarketToolEntries; schema: document/isolation/lot ids | source-verified |
| Reachable | Partially functional | specialty domain; M/A/E | source-verified |
| Executed | Partially functional | refugeComplianceMet, REFUGE_REQUIRED_PCT, cleanoutHoursRequired, stewardshipAudit, seedSkuGateMet (engine/specialty-contracts.ts); Night caller: None (synchronous) | source-verified |
| Effective | Partially functional | Gates evaluated against records, not planted-stand evidence | source-verified |
| Observable and recoverable | Partially functional | Observed specialty opportunities; source symbols: tools/registry/markets-specialty.ts#specialtyMarketToolEntries | source-verified |
| Settled and durable | Partially functional | No direct cash on gate; state/invariants: Contract record seam | source-verified |
| Repeatable and economical | Partially functional | refugeComplianceMet (:378) evaluates refuge acres from records, not a planted stand; stewardAudit(true) is caller-independent but no planted-refuge evidence is required (VS-04). source-verified. | source-verified |

## Complete end-to-end trace

| Aspect | Current value (exact source symbol where named) | Label |
| --- | --- | --- |
| Public tool / action | file_specialty_document, record_isolation, relicense_seed (M/A/E) | source-verified |
| Exact schema (aliases / required / alternatives) | document/isolation/lot ids | source-verified |
| Registration entry (exactly one) | tools/registry/markets-specialty.ts#specialtyMarketToolEntries | source-verified |
| Availability predicate | specialty domain; M/A/E | source-verified |
| Handler | refugeComplianceMet, REFUGE_REQUIRED_PCT, cleanoutHoursRequired, stewardshipAudit, seedSkuGateMet (engine/specialty-contracts.ts) | source-verified |
| Engine mutation | Gates evaluated against records, not planted-stand evidence | source-verified |
| Scheduler / Night caller | None (synchronous) | source-verified |
| Persisted state and invariants | Contract record seam | source-verified |
| Observation / alert | Observed specialty opportunities | source-verified |
| Ledger / NAV settlement | No direct cash on gate | source-verified |
| Exact source symbol and evidence class | All claims above re-derived from current `src/` this session; no runtime success claimed | source-verified |

## Trace narrative

refugeComplianceMet (:378) evaluates refuge acres from records, not a planted stand; stewardAudit(true) is caller-independent but no planted-refuge evidence is required (VS-04). source-verified.

## Findings touching this stage

- **VS-04 [Low, OPEN]** — Stewardship audit clears refuge without planted-stand evidence

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
