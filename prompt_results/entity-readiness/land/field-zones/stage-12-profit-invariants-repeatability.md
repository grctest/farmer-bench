# Stage 12 - Profit, invariants and repeatability

**Stage question:** Can a fixed-seed realism season on one zoned field be reconciled, repeated, and shown to fail safely on invalid zones, out-of-range potential and blocked spray?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Not verifiable | - |
| Effective | Not verifiable | - |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not verifiable | - |

## Evidence matrix

| Claim | Exact file/symbol | Evidence class | Verdict |
|-------|-------------------|----------------|---------|
| Invariants check zone count 1..6, ids, acres, yield bounds, history caps | `src/farmbench/engine/state/invariants-advanced-systems.ts#assertRealismContracts` (228-262); `invariants-extra.ts` (2150-2200) | source-verified | confirmed |
| Invalid count/potential/acres are refused non-destructively | `src/farmbench/engine/field-zones.ts#assertFieldZones` (72-171); `advanced-systems.ts` (2557-2566) | source-verified | confirmed |
| Zone commits are idempotent through commit bits | `scheduler/work-orders.ts#commitZone` (1372); `scheduler/index.ts` (1128-1160) | source-verified | confirmed |
| Zone histories persist across seasons (year-keyed, four-season cap) | `field-history.ts#withFieldHistory` (27-49); `#withFieldZoneHistories` (604-645) | source-verified | confirmed |
| Zone stands persist on `ZoneState` and pass invariants | `src/farmbench/engine/state/field-state.ts` (`zones`), `invariants-advanced-systems.ts` | source-verified | confirmed |
| Profit is not established: no fixed-seed run was executed | - | - | not verified |

## Trace

Intended: seed 1, `realism_v1`, one field, zones committed, zone plant/spray/harvest, harvest roll-up vs sale, second season to prove persistence. Source shows the persistence and guard paths; no runtime evidence was produced.

## Gaps

- Runtime is **not re-probed**. Technical support is source-established for the guards and persistence; economic viability is unproven.
