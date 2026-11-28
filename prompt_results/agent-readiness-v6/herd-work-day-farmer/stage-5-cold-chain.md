# Stage 5 — Cold chain

**Stage verdict:** Partially functional. **Evidence class:** source-verified (current `src/` read). Runtime: **not re-probed** (no operator authorization for a dispatcher probe).

## Evidence matrix (prompt section-3 gate check)

| Gate | Status | Evidence | Label |
| --- | --- | --- | --- |
| Exposed | Partially functional | tools/registry/herd-work.ts + herd-health registry; schema: no public manage_fridge action in current registry | source-verified |
| Reachable | Partially functional | livestock domain; M/A/E | source-verified |
| Executed | Partially functional | advanceHerdWorkNight (engine/herd-work.ts:438), vaccineEfficacy (engine/vaccine-efficacy.ts, re-export at herd-work.ts:29); Night caller: advanceHerdWorkNight via createLaborSystem (engine/labor-system.ts:700), owner-only | source-verified |
| Effective | Partially functional | Fridge warms without power into vaccineEfficacy | source-verified |
| Observable and recoverable | Partially functional | status exposes fridge/efficacy; source symbols: tools/registry/herd-work.ts + herd-health registry | source-verified |
| Settled and durable | Partially functional | No direct cash; state/invariants: Efficacy persisted on herd state | source-verified |
| Repeatable and economical | Partially functional | There is no public manage_fridge action; grid/generator state reaches efficacy through the owner-only Night pass. Re-export and Night caller are live. source-verified. | source-verified |

## Complete end-to-end trace

| Aspect | Current value (exact source symbol where named) | Label |
| --- | --- | --- |
| Public tool / action | husbandry_task vaccinate, run_herd_diagnostic kind=vaccinate, manage_herd_work action=status | source-verified |
| Exact schema (aliases / required / alternatives) | no public manage_fridge action in current registry | source-verified |
| Registration entry (exactly one) | tools/registry/herd-work.ts + herd-health registry | source-verified |
| Availability predicate | livestock domain; M/A/E | source-verified |
| Handler | advanceHerdWorkNight (engine/herd-work.ts:438), vaccineEfficacy (engine/vaccine-efficacy.ts, re-export at herd-work.ts:29) | source-verified |
| Engine mutation | Fridge warms without power into vaccineEfficacy | source-verified |
| Scheduler / Night caller | advanceHerdWorkNight via createLaborSystem (engine/labor-system.ts:700), owner-only | source-verified |
| Persisted state and invariants | Efficacy persisted on herd state | source-verified |
| Observation / alert | status exposes fridge/efficacy | source-verified |
| Ledger / NAV settlement | No direct cash | source-verified |
| Exact source symbol and evidence class | All claims above re-derived from current `src/` this session; no runtime success claimed | source-verified |

## Trace narrative

There is no public manage_fridge action; grid/generator state reaches efficacy through the owner-only Night pass. Re-export and Night caller are live. source-verified.

## Now-fixed items recorded here

- **HW-05 [RESOLVED]** — Weight baseline, cold-chain and efficacy wiring are live

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
