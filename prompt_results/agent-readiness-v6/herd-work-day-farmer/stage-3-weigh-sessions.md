# Stage 3 — Weigh sessions

**Stage verdict:** Partially functional. **Evidence class:** source-verified (current `src/` read). Runtime: **not re-probed** (no operator authorization for a dispatcher probe).

## Evidence matrix (prompt section-3 gate check)

| Gate | Status | Evidence | Label |
| --- | --- | --- | --- |
| Exposed | Partially functional | tools/registry/herd-work.ts#herdWorkToolEntries; schema: sessionId/session_id; no caller weight accepted | source-verified |
| Reachable | Partially functional | livestock domain; M/A/E | source-verified |
| Executed | Partially functional | runWeighSession (engine/herd-work.ts), DEFAULT_CULL_WEIGHT_KG (engine/livestock-breeding.ts:108); Night caller: Crop scheduler not involved | source-verified |
| Effective | Partially functional | Seeded reading, average-weight update, one-time completion | source-verified |
| Observable and recoverable | Partially functional | Session result data; source symbols: tools/registry/herd-work.ts#herdWorkToolEntries | source-verified |
| Settled and durable | Partially functional | No sale mutation here; state/invariants: Weight persisted on herd; fallback is species-specific (:236) | source-verified |
| Repeatable and economical | Partially functional | runWeighSession uses DEFAULT_CULL_WEIGHT_KG per species (herd-work.ts:236, livestock-breeding.ts:108) so an unweighed herd cannot invent a 500 kg sheep or inflate auction/processor book value. source-verified. | source-verified |

## Complete end-to-end trace

| Aspect | Current value (exact source symbol where named) | Label |
| --- | --- | --- |
| Public tool / action | manage_herd_work action=weigh (M/A/E) | source-verified |
| Exact schema (aliases / required / alternatives) | sessionId/session_id; no caller weight accepted | source-verified |
| Registration entry (exactly one) | tools/registry/herd-work.ts#herdWorkToolEntries | source-verified |
| Availability predicate | livestock domain; M/A/E | source-verified |
| Handler | runWeighSession (engine/herd-work.ts), DEFAULT_CULL_WEIGHT_KG (engine/livestock-breeding.ts:108) | source-verified |
| Engine mutation | Seeded reading, average-weight update, one-time completion | source-verified |
| Scheduler / Night caller | Crop scheduler not involved | source-verified |
| Persisted state and invariants | Weight persisted on herd; fallback is species-specific (:236) | source-verified |
| Observation / alert | Session result data | source-verified |
| Ledger / NAV settlement | No sale mutation here | source-verified |
| Exact source symbol and evidence class | All claims above re-derived from current `src/` this session; no runtime success claimed | source-verified |

## Trace narrative

runWeighSession uses DEFAULT_CULL_WEIGHT_KG per species (herd-work.ts:236, livestock-breeding.ts:108) so an unweighed herd cannot invent a 500 kg sheep or inflate auction/processor book value. source-verified.

## Findings touching this stage

- **HW-02 [Medium, OPEN]** — Operator qualification echoes caller skill only on rejection

## Now-fixed items recorded here

- **HW-05 [RESOLVED]** — Weight baseline, cold-chain and efficacy wiring are live

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
