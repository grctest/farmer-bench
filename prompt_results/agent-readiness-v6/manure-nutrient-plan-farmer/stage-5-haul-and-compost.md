# Stage 5 — Haul and compost

**Stage verdict:** Partially functional. **Evidence class:** source-verified (current `src/` read). Runtime: **not re-probed** (no operator authorization for a dispatcher probe).

## Evidence matrix (prompt section-3 gate check)

| Gate | Status | Evidence | Label |
| --- | --- | --- | --- |
| Exposed | Partially functional | tools/registry/manure-storage.ts#manureStorageToolEntries; schema: haul quantity + freight; pile/turn/apply take windrow/facility ids | source-verified |
| Reachable | Partially functional | manure domain; M/A/E | source-verified |
| Executed | Partially functional | haulManure (:592), buildCompostPile (:691), turnCompost (:749), applyFinishedCompost (:795); Night caller: Night curing caller: advanceManureStorageNight via finance-system.ts:147 | source-verified |
| Effective | Partially functional | Feedstock drawdown; windrow curing via bernoulli heat roll in advanceManureStorageNight (:496-); applyFinishedCompost routes through applySoilAmendment (engine/soil-amendments.ts) | source-verified |
| Observable and recoverable | Partially functional | manureAlerts reports curing state; source symbols: tools/registry/manure-storage.ts#manureStorageToolEntries | source-verified |
| Settled and durable | Partially functional | haulManure posts freight-derived export economics; no sell_bulk_lot substitution for facility inventory; state/invariants: Windrow cured state + facility level persisted | source-verified |
| Repeatable and economical | Partially functional | applyFinishedCompost calls applySoilAmendment at engine/manure-storage.ts:809, so finished compost reaches the real soil path; haul economics are freight-derived in-engine. source-verified. | source-verified |

## Complete end-to-end trace

| Aspect | Current value (exact source symbol where named) | Label |
| --- | --- | --- |
| Public tool / action | manage_manure action=haul/sell/pile/turn/apply (M/A/E) | source-verified |
| Exact schema (aliases / required / alternatives) | haul quantity + freight; pile/turn/apply take windrow/facility ids | source-verified |
| Registration entry (exactly one) | tools/registry/manure-storage.ts#manureStorageToolEntries | source-verified |
| Availability predicate | manure domain; M/A/E | source-verified |
| Handler | haulManure (:592), buildCompostPile (:691), turnCompost (:749), applyFinishedCompost (:795) | source-verified |
| Engine mutation | Feedstock drawdown; windrow curing via bernoulli heat roll in advanceManureStorageNight (:496-); applyFinishedCompost routes through applySoilAmendment (engine/soil-amendments.ts) | source-verified |
| Scheduler / Night caller | Night curing caller: advanceManureStorageNight via finance-system.ts:147 | source-verified |
| Persisted state and invariants | Windrow cured state + facility level persisted | source-verified |
| Observation / alert | manureAlerts reports curing state | source-verified |
| Ledger / NAV settlement | haulManure posts freight-derived export economics; no sell_bulk_lot substitution for facility inventory | source-verified |
| Exact source symbol and evidence class | All claims above re-derived from current `src/` this session; no runtime success claimed | source-verified |

## Trace narrative

applyFinishedCompost calls applySoilAmendment at engine/manure-storage.ts:809, so finished compost reaches the real soil path; haul economics are freight-derived in-engine. source-verified.

## Now-fixed items recorded here

- **MF-07 [RESOLVED]** — Finished compost reaches the soil path

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
