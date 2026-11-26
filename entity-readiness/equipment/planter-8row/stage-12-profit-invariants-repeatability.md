# Stage 12 — Profit, invariants and repeatability

**Stage verdict: Not verifiable.** Source-level invariants, ledger and tick wiring are present, but no fixed-seed 365-day entity run was performed (probes not authorized), and no entity-specific margin can be claimed. The published whole-farm reference is a `committed-artifact` only. All code claims `source-verified`.

## Evidence matrix

| Claim | Source symbol (`file:line`) | Evidence class | Gate |
|---|---|---|---|
| One canonical tick order with invariant check after each tick | `src/farmbench/engine/tick.ts:20-35` `CANONICAL_SYSTEM_ORDER`, `runTick` | source-verified | Settled |
| Machinery and scheduler systems are in the standard system set | `engine/systems.ts:192` `createMachinerySystem`; `tick.ts:20-35`; `systems.ts` scheduler factory | source-verified | Executed |
| `assertStateInvariants` checks unique ids (machine, operator, bound machine), non-negative safe-integer machine values, ledger cash == `finance.cashCents` | `engine/state/invariants.ts:795`, `842`, `896-905`, hub cross-cutting rules (`lat.md/invariants.md:11`) | source-verified | Settled |
| `postLedgerEntry` rejects unbalanced postings; all planter cash paths use `applyEffects` | `engine/ledger.ts#postLedgerEntry`; `engine/effects.ts#applyEffects:104-118` | source-verified | Settled |
| `scoreFarmRun` counts machinery resale + receivables, dual bases, bankruptcy gate | `engine/scoring.ts:452-518`, `657-665`, `FORCED_LIQUIDATION_HAIRCUTS`, `bankruptcyReason` | source-verified | Settled |
| Condition, calibration ordinal and field compaction persist across year boundary via absolute ordinal/day indexing | `machinery.ts:367-376` `dayOrdinal`; `machinery-system.ts:626`/`1103` year-stamped exposure; `crop-completion.ts:738` field compaction | source-verified | Repeatable |
| Published reference year is profitable on seed 3 only | `README.md:3-7`, `CHANGELOG.md:83` (agent-readiness summary), `docs/reference/scripted-year-baseline.json` | committed-artifact | Economic (not entity proof) |
| No fixed-seed planter-specific 365-day run; no entity margin measured | This audit's method section | source-verified (method) | Economic — Not verifiable |

## End-to-end trace

1. **Public tool / action + exact schema.** Full planter lifecycle surface: `buy_machine`/`lease_machine`, `configure_machine`, `calibrate_equipment`, `plant_field`, `repair_machine`, `schedule_maintenance`, `lay_up_machine`, `refuel`, `settle_machine_auction` / `sell_machine`, plus observation tools.
2. **Registration / availability predicate.** `TOOL_REGISTRY` assembled once from ordered domain arrays (`tools/registry.ts:113-193`, `380-429`), unique names asserted (432-441), provider view filters placeholders (520-522), state availability at 498-517; dispatcher enforces at `runner/dispatcher.ts:481`, `937`, `1073-1089`.
3. **Handler.** Validation/normalization/idempotency: `validateToolArgs` (`runner/tool-validation.ts:39-71`), `normalizeToolArgKeys` (`runner/dispatcher.ts:1387`, `tools/registry-types.ts:276`), content-addressed idempotency (`dispatcher.ts:774-775`, `804-867`).
4. **Engine mutation.** Handler → engine state changes documented in stages 1-11; all cash through `applyEffects`.
5. **Scheduler / Night caller.** `runTick` runs ordered systems including scheduler then machinery then finance then scoring/observation; Night-only machinery passes at `machinery-system.ts:301-314`.
6. **Persisted state + invariants.** Invariants on every tick and persisted read; year/ordinal math preserves calibration/service/exposure across boundaries.
7. **Observation / alert.** `buildObservation` and notices disclosed throughout; no runtime snapshot was captured here.
8. **Ledger / NAV settlement.** Single-source postings; NAV buckets reconcile (`scoring.ts#reconcileNavBreakdown`).
9. **Exact source symbols**: as listed. **Evidence class:** `source-verified` for code; `committed-artifact` for the published reference; **no runtime-probed evidence**.

## Seven gates

| Gate | Result | Note |
|---|---|---|
| Exposed | Pass (source) | Full lifecycle tool surface registered once. |
| Reachable | Pass (source) | Predicates are source-verified; no runtime confirmation. |
| Executed | Pass (source) | Dispatcher and systems wired in canonical order. |
| Effective | Partial | F-01/F-02/F-03/F-04 reduce end-to-end consequence. |
| Observable + recoverable | Pass (source) | Notices/alerts/enabling tools present. |
| Settled + durable | Pass (source) | Invariants/ledger are source-verified to hold; not runtime-replayed. |
| Repeatable + economical | **Not verifiable** | No fixed-seed run; reference profitability is whole-farm, not entity-specific. |

## Seven-gate summary across all stages

| Gate | Fully passing stages | Partial stages | Failing/unverifiable stages |
|---|---|---|---|
| Exposed | 1,2,3,4,5,6,7,8,9,10,11,12 | — | — |
| Reachable | 1,3,4,5,6,7,8,9,10,11,12 | 2 | — |
| Executed | 1,3,4,5,6,7,8,9,10,11,12 | 2 | — |
| Effective | 1,3,6,10 | 2,4,5,7,8,9,11 | 12 (partial) |
| Observable+recoverable | 1,2,3,5,6,7,8,9,10,11,12 | 4 | — |
| Settled+durable | 1-12 (source) | — | 12 (not runtime-replayed) |
| Repeatable+economical | 1,3,6,7,9,10,11 | 2,4,5,8 | 12 (Not verifiable) |

**Stage finding links:** F-01 through F-11 (see [findings-and-fixes.md](findings-and-fixes.md)); economic verdict deliberately withheld.
