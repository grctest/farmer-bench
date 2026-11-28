# Stage 3 — Arrival control

**Stage verdict:** Partially functional. **Evidence class:** source-verified (current `src/` read). Runtime: **not re-probed** (no operator authorization for a dispatcher probe).

## Evidence matrix (prompt section-3 gate check)

| Gate | Status | Evidence | Label |
| --- | --- | --- | --- |
| Exposed | Partially functional | tools/livestock/registry-livestock-sales.ts, tools/livestock/registry-livestock-followups.ts; schema: movement permit takes destination/contact args; certificateId caller value is echoed in ignoredArgs | source-verified |
| Reachable | Partially functional | livestock domain; M/A/E | source-verified |
| Executed | Partially functional | appendHerdMovement, issueMovementCertificate, certificateForHerd (engine/livestock-movements.ts); Night caller: None (synchronous) | source-verified |
| Effective | Partially functional | Purchase movement writes arrivalStandstill; permit writes certificate seam | source-verified |
| Observable and recoverable | Partially functional | EVASION_SPREAD/AVIAN_EVASION notices (:295,:315); source symbols: tools/livestock/registry-livestock-sales.ts, tools/livestock/registry-livestock-followups.ts | source-verified |
| Settled and durable | Partially functional | postEvasionFine in sale gate (:452); state/invariants: HERD_MOVEMENT_CAP=256; certificateForHerd reads capped list (:432) | source-verified |
| Repeatable and economical | Partially functional | unreported avian HPAI permit returns evasion flag allowed:true (livestock-movements.ts:244-279); the fine is posted only later by postEvasionFine in the sale gate, so no sale means no fine (BF-02). Cap eviction can drop certificate history (BF-03). Evasion notices use day-only ids (BF-04). source-verified. | source-verified |

## Complete end-to-end trace

| Aspect | Current value (exact source symbol where named) | Label |
| --- | --- | --- |
| Public tool / action | buy_livestock (M/A/E), manage_livestock action=movement/movement_permit/movement_paperwork (M/A/E) | source-verified |
| Exact schema (aliases / required / alternatives) | movement permit takes destination/contact args; certificateId caller value is echoed in ignoredArgs | source-verified |
| Registration entry (exactly one) | tools/livestock/registry-livestock-sales.ts, tools/livestock/registry-livestock-followups.ts | source-verified |
| Availability predicate | livestock domain; M/A/E | source-verified |
| Handler | appendHerdMovement, issueMovementCertificate, certificateForHerd (engine/livestock-movements.ts) | source-verified |
| Engine mutation | Purchase movement writes arrivalStandstill; permit writes certificate seam | source-verified |
| Scheduler / Night caller | None (synchronous) | source-verified |
| Persisted state and invariants | HERD_MOVEMENT_CAP=256; certificateForHerd reads capped list (:432) | source-verified |
| Observation / alert | EVASION_SPREAD/AVIAN_EVASION notices (:295,:315) | source-verified |
| Ledger / NAV settlement | postEvasionFine in sale gate (:452) | source-verified |
| Exact source symbol and evidence class | All claims above re-derived from current `src/` this session; no runtime success claimed | source-verified |

## Trace narrative

unreported avian HPAI permit returns evasion flag allowed:true (livestock-movements.ts:244-279); the fine is posted only later by postEvasionFine in the sale gate, so no sale means no fine (BF-02). Cap eviction can drop certificate history (BF-03). Evasion notices use day-only ids (BF-04). source-verified.

## Findings touching this stage

- **BF-02 [Medium, OPEN]** — Unreported HPAI evasion fine is deferred to a later sale
- **BF-03 [Medium, OPEN]** — Movement cap eviction can drop certificate history
- **BF-04 [Low, OPEN]** — Evasion and contact-spread notices use day-only ids

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
