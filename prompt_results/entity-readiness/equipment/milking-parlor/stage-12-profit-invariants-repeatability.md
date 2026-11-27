# Stage 12 — Profit, invariants and repeatability

**Stage verdict: Not verifiable (source-only).** The settlement, invariant and tick scaffolding is real, and state seams exist for a second year. No fixed-seed 365-day dispatcher run was authorized, so no cash/NAV reconciliation, parlor-specific margin or second-year replay is claimed. The published reference profitability belongs to the generic scripted driver, not to this entity.

## Evidence matrix

| Check | What current source shows | Symbol (`file:line`) | Class |
|---|---|---|---|
| Ledger postings balanced | `postLedgerEntry` rejects unbalanced entries; `assertLedgerBalanced` per check | `src/farmbench/engine/ledger.ts#postLedgerEntry,#assertLedgerBalanced` | source-verified |
| Tick validates invariants | `runTick` advances systems then `assertStateInvariants` | `src/farmbench/engine/tick.ts:80-103` | source-verified (slot order at `26-43`) |
| Persisted read revalidates | `parsePersistedState` + `assertStateInvariants` on trusted reads | `src/farmbench/persistence/persisted-json.ts#parsePersistedState`; `src/farmbench/engine/facade.ts#snapshot` | source-verified |
| NAV counts parlor & receivables | `computeDetailedNav` machinery + receivables buckets | `src/farmbench/engine/scoring.ts:461-462,488,549-579` | source-verified |
| Second-year persistence | Herd mastitis/SCC/treatments/lactation and machine condition seams persist; `layUpYearIndex`/`coldExposureCount` keyed by year | `src/farmbench/engine/state/herd-state.ts:165-192`; `src/farmbench/engine/machinery-system.ts:1030-1041,1098-1117` | source-verified |
| Fixed-seed reconciliation | Not run; no dispatcher probe authorized | prompt §2 / this audit's verification.md | runtime not re-probed |
| Generic reference profit | Published scripted-year result: seed 1 −2,103,118¢, seed 2 −2,968,792¢, seed 3 +431,722¢; flags checked bidirectionally | `README.md:3`; `CHANGELOG.md:14`; `lat.md/validity-evidence.md:11` | committed-artifact / historical |
| Entity-specific profitability | No parlor-channel revenue/cost accounting; parlor condition never changes milk output | `src/farmbench/engine/livestock-tick-helpers.ts:513-539`; `src/farmbench/tools/livestock/registry-livestock.ts:723-743` | source-verified (defect MP-04) |

## Full trace

- **Public tool / action + exact schema.** Reconciliation would use `buy_machine`/`lease_machine`, `manage_livestock set_milking/collect/treat`, `repair_machine`, `schedule_maintenance`, `lay_up_machine`, `sell_product`/`sell_machine`/auction tools, `get_observation`, `get_machinery_status`, `get_farm_plan_variance`. All are registered once with generated or declared schemas as traced in stages 1–11.
- **Registration / availability predicate.** Four phases × 365 days; night is non-interactive (`src/farmbench/engine/clock.ts#PHASE_WINDOWS`), horizon clamped by `SEASON_HORIZON_DAYS` and dispatcher `horizonEndAbsoluteDay` (`dispatcher.ts:1195-1223`).
- **Handler.** No handler was invoked in this audit; source traces stop at the handler boundary.
- **Engine mutation.** Money moves through `applyEffects`/`postLedgerEntry`; machinery condition through `withRecomputedResale`; milk quantity/quality through nightly livestock tick; all converge in NAV via `scoreFarmRun`.
- **Scheduler / Night caller.** `CANONICAL_SYSTEM_ORDER` fixes livestock (slot 6) before machinery (slot 9) before finance/scoring (`tick.ts:26-43`); `runTick` rejects divergent system sets.
- **Persisted state + invariants.** Safe-integer money, unique machine ids, bounded machine economics and work-order bindings are checked by the invariant hub (`invariants.ts:795,896-904`); snapshots re-verify hashes on read (`persistence/snapshot-storage.ts#parseSnapshotRow`).
- **Observation / alert.** `buildObservation` supplies cash runway, NAV, notices, deadlines and opportunities; no parlor-specific profit readout exists beyond `get_machinery_status` quotes.
- **Ledger / NAV settlement.** Collect credits `livestock_sales` at book value and sale credits only the margin over book (`registry-livestock.ts:917-929`; `registry-livestock-sales.ts:911-937`); the parlor asset enters NAV at resale and leaves on sale/auction, but is never removed on lease expiry.
- **Exact symbols / evidence class.** Structural claims **source-verified**; published reference figures are **committed-artifact** and **historical**; all runtime/profit claims for this entity are explicitly **not re-probed**.
