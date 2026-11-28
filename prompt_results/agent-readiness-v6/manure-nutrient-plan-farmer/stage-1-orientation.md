# Stage 1 — Orientation

**Stage verdict:** Partially functional. **Evidence class:** source-verified (current `src/` read). Runtime: **not re-probed** (no operator authorization for a dispatcher probe).

## Evidence matrix (prompt section-3 gate check)

| Gate | Status | Evidence | Label |
| --- | --- | --- | --- |
| Exposed | Partially functional | tools/registry/compliance.ts#complianceToolEntries, tools/registry/manure-storage.ts#manureStorageToolEntries, tools/registry/observe.ts#observeToolEntries; schema: status reads take no caller economics; manage_manure status takes no facility id | source-verified |
| Reachable | Partially functional | domain observe/compliance; phase * for reads | source-verified |
| Executed | Partially functional | manureManagementStatus (engine/manure-management.ts:107), mmpCadenceView (engine/manure-storage.ts:1048); Night caller: None (reads) | source-verified |
| Effective | Partially functional | Read-only: no engine mutation | source-verified |
| Observable and recoverable | Partially functional | buildObservation (engine/observe.ts) + manureAlerts (engine/manure-storage.ts:942); source symbols: tools/registry/compliance.ts#complianceToolEntries, tools/registry/manure-storage.ts#manureStorageToolEntries, tools/registry/observe.ts#observeToolEntries | source-verified |
| Settled and durable | Partially functional | None (reads); state/invariants: Reads extendedSystems.compliance + manureStorage.facilities | source-verified |
| Repeatable and economical | Partially functional | Status advertises annualUpdateEnforcement/constructionPermitEnforcement as the literal unconfigured (manure-management.ts:201,214) while a live Night sweep enforces penalties; effectiveAnimalUnits is max(CFO+storage AU, herd AU) (manure-management.ts:139-151), so applicability is reachable from registered storage. source-verified. | source-verified |

## Complete end-to-end trace

| Aspect | Current value (exact source symbol where named) | Label |
| --- | --- | --- |
| Public tool / action | get_mmp_status (*), get_manure_applications (*), manage_manure action=status (M/A/E), get_field_status (*) | source-verified |
| Exact schema (aliases / required / alternatives) | status reads take no caller economics; manage_manure status takes no facility id | source-verified |
| Registration entry (exactly one) | tools/registry/compliance.ts#complianceToolEntries, tools/registry/manure-storage.ts#manureStorageToolEntries, tools/registry/observe.ts#observeToolEntries | source-verified |
| Availability predicate | domain observe/compliance; phase * for reads | source-verified |
| Handler | manureManagementStatus (engine/manure-management.ts:107), mmpCadenceView (engine/manure-storage.ts:1048) | source-verified |
| Engine mutation | Read-only: no engine mutation | source-verified |
| Scheduler / Night caller | None (reads) | source-verified |
| Persisted state and invariants | Reads extendedSystems.compliance + manureStorage.facilities | source-verified |
| Observation / alert | buildObservation (engine/observe.ts) + manureAlerts (engine/manure-storage.ts:942) | source-verified |
| Ledger / NAV settlement | None (reads) | source-verified |
| Exact source symbol and evidence class | All claims above re-derived from current `src/` this session; no runtime success claimed | source-verified |

## Trace narrative

Status advertises annualUpdateEnforcement/constructionPermitEnforcement as the literal unconfigured (manure-management.ts:201,214) while a live Night sweep enforces penalties; effectiveAnimalUnits is max(CFO+storage AU, herd AU) (manure-management.ts:139-151), so applicability is reachable from registered storage. source-verified.

## Findings touching this stage

- **MF-01 [Medium, OPEN]** — MMP status advertises unconfigured cadence while a live Night sweep enforces it
- **MF-02 [Low, OPEN]** — Cadence helper set has no production caller

## Now-fixed items recorded here

- **MF-06 [RESOLVED]** — Prior v6 finding that the MMP AU threshold was unreachable is stale

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
