# Stage 3 — Storage

**Stage verdict:** Partially functional. **Evidence class:** source-verified (current `src/` read). Runtime: **not re-probed** (no operator authorization for a dispatcher probe).

## Evidence matrix (prompt section-3 gate check)

| Gate | Status | Evidence | Label |
| --- | --- | --- | --- |
| Exposed | Partially functional | tools/registry/manure-storage.ts#manureStorageToolEntries; schema: register takes facility kind + capacityKg; status read needs no id | source-verified |
| Reachable | Partially functional | manure domain; active with storage facilities | source-verified |
| Executed | Partially functional | registerManureFacility (engine/manure-storage.ts:297), advanceManureStorageNight (:450); Night caller: advanceManureStorageNight called by createFinanceSystem (engine/finance-system.ts:147), after settlementSweepsNight | source-verified |
| Effective | Partially functional | Writes extendedSystems.manureStorage.facilities: levelKg, capacityKg, kind | source-verified |
| Observable and recoverable | Partially functional | manureAlerts (:942) emits MANURE_OVERFLOW notices with unique ids (:481); source symbols: tools/registry/manure-storage.ts#manureStorageToolEntries | source-verified |
| Settled and durable | Partially functional | pay() posts overflow fine to fines/cash nightly while generation continues; state/invariants: Facility level clamped to capacity; MANURE_STORAGE_KINDS overflow fines 8k/12k/18k (:84-87) | source-verified |
| Repeatable and economical | Partially functional | Fill uses the single herd-authoritative pool (generation = manureReconciliation(state).fillKg / facility count, :460-462) and drawdown consumes direct apply_manure records that are not double-debited (:440-445). The overflow fine recurs every night while over capacity because the level is clamped, not the generation stopped (MF-04). source-verified. | source-verified |

## Complete end-to-end trace

| Aspect | Current value (exact source symbol where named) | Label |
| --- | --- | --- |
| Public tool / action | manage_manure action=register/status (M/A/E) | source-verified |
| Exact schema (aliases / required / alternatives) | register takes facility kind + capacityKg; status read needs no id | source-verified |
| Registration entry (exactly one) | tools/registry/manure-storage.ts#manureStorageToolEntries | source-verified |
| Availability predicate | manure domain; active with storage facilities | source-verified |
| Handler | registerManureFacility (engine/manure-storage.ts:297), advanceManureStorageNight (:450) | source-verified |
| Engine mutation | Writes extendedSystems.manureStorage.facilities: levelKg, capacityKg, kind | source-verified |
| Scheduler / Night caller | advanceManureStorageNight called by createFinanceSystem (engine/finance-system.ts:147), after settlementSweepsNight | source-verified |
| Persisted state and invariants | Facility level clamped to capacity; MANURE_STORAGE_KINDS overflow fines 8k/12k/18k (:84-87) | source-verified |
| Observation / alert | manureAlerts (:942) emits MANURE_OVERFLOW notices with unique ids (:481) | source-verified |
| Ledger / NAV settlement | pay() posts overflow fine to fines/cash nightly while generation continues | source-verified |
| Exact source symbol and evidence class | All claims above re-derived from current `src/` this session; no runtime success claimed | source-verified |

## Trace narrative

Fill uses the single herd-authoritative pool (generation = manureReconciliation(state).fillKg / facility count, :460-462) and drawdown consumes direct apply_manure records that are not double-debited (:440-445). The overflow fine recurs every night while over capacity because the level is clamped, not the generation stopped (MF-04). source-verified.

## Findings touching this stage

- **MF-04 [Medium, OPEN]** — Storage overflow fine re-charges every night while generation continues

## Now-fixed items recorded here

- **MF-06 [RESOLVED]** — Prior v6 finding that the MMP AU threshold was unreachable is stale

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
