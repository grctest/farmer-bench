# Stage 13 — Profit, invariants and repeatability

**Stage verdict:** **Not verifiable as economically viable**. Source-level reconciliation shows every cost line has a live posting path and invariants run each tick, but no fixed-seed 365-day dispatcher probe was authorized, so no runtime success or seed-specific profitability is claimed. Source arithmetic additionally proves the planter's 3 ac/h identity is not authoritative (PP4-03) and that condition can be restored for free (PP4-06), so even a published reference profit would not establish this entity's profitability.

**Persona/evidence:** seed **not selected** (no probe authorized), ruleset `standard`, opening scenario catalog opening farm, horizon 365 days. All facts below are **source-verified**; no runtime-probed claim.

## Evidence matrix

| Gate | Source symbol (file:line) | Evidence class | Result |
|---|---|---|---|
| Reconciliation path — purchase/lease, seed, N, diesel, attach/travel, calibration, service, parts, lay-up, resale all post | stages 1–11 traces above | source-verified | PASS as control flow |
| Cost basis is state-derived, not caller-controlled | `machinery.ts:266-315,585-615,1195-1319`; `fuel-pricing.ts`; `scoring.ts:461-571` | source-verified | PARTIAL — rate caller-controlled (PP4-03) |
| Repeat second season — condition/hours/service/calibration memory persists | `machine.calibrationDays`, `engineHours`, `lastServiceEngineHours`; `calibration.ts:202-230`; `machinery-system.ts:990-1119` | source-verified | PARTIAL — no un-lay-up (PP4-07), lease never returns (PP4-05) |
| Guard paths fail safely | stage 12 matrix | source-verified | PARTIAL |
| Fixed-seed 365-day run reaches terminal state without harness faults | not run (dispatcher probes not authorized) | not re-probed | **NOT VERIFIABLE** |
| Technical support vs economic viability reported separately | README verdicts | source-verified | PASS |
| Invariants survive tick/year boundary | `tick.ts:80-103`; `invariants.ts:699-700,795-903`; `facade.ts:187,247,309` | source-verified | PASS |

## Full trace

- **Public tool / action + exact schema.** Full public sequence for one cycle: `get_machinery_status` → `buy_machine` (or `lease_machine`) → `calibrate_equipment {kind:'planter'}` → `refuel {grade:'winter'|'summer'}` → `plant_field` → `activate_work_order` → `fertilise_field` (N) → `schedule_maintenance` / `repair_machine` → `lay_up_machine` → `sell_machine` / auction. Several of these arguments are hidden from exported schemas (PP4-04), so the sequence is not fully expressible by a schema-conformant provider.
- **Registration / availability predicate.** Verified in stages 1–11; all tools are single-registered and provider-visible, phase M/A/E except status/`*` and maintenance `E`; `providerVisibleTools` excludes placeholders only (`tools/registry.ts:520-522`).
- **Handler.** Each handler writes once and returns the resulting state; dual-post guards (`cashAlreadyPosted`) prevent double cash legs (`equipment-acquisition.ts:12-14,29-43,60-67`).
- **Engine mutation.** Purchase/lease posts cash and stamps asset; seed/fertilizer/fuel post expenses and draw inventory; wear/hours/condition/calibration stamps persist; lay-up/cold exposure reduce condition/resale; sale removes the asset and posts proceeds. Catalog 2200 lb/ac seed (`potato.json:35-37`) and 200 lb/ac N (`:103`) are the only rate authorities in the catalog, but seedUnits is caller-supplied (PP4-10) and N is not exposed (PP4-08).
- **Scheduler / Night caller.** `runTick` advances the four-phase clock; Night systems run in fixed order (`lat.md/finance.md:13-17`; `machinery-system.ts:301-314`; `scheduler/index.ts`); `endPhase`/`facade` assert invariants and hash state (`tick.ts:103`; `facade.ts:187,247,309`).
- **Persisted state + invariants.** `assertStateInvariants` checks cash=ledger cash, unique machine ids, unique bound machines, bounded condition and non-negative integer money/quantities (`invariants.ts:699-700,795-903`); `stateHash` recomputes canonical truth (`lat.md/remediation-state.md:11-15`). Known economic (not invariant) leaks: PP4-05, PP4-06, PP4-10.
- **Observation / alert.** `buildObservation` provides NAV, work orders, notices, opportunities and pending inputs (`lat.md/tools.md:19-24`); `get_machinery_status` provides condition/service/resale readouts; `get_nitrogen_balance`/`get_nutrient_status` provide soil N but no potato target (PP4-08).
- **Ledger / NAV settlement.** `scoreFarmRun` sums `resaleValueCents` for surviving machinery and cash/proceeds for sold machinery (`scoring.ts:461-462,549-571`); `postLedgerEntry` rejects unbalanced postings; `assertLedgerBalanced` runs with invariants. No seed was run, so no NAV, cash delta or profit figure is asserted here.
- **Repeatability.** Source shows no structural blocker to a second 365-day cycle: calibration stamps, hours, condition and lay-up stamps are persisted fields (`calibrationDays`, `engineHours`, `lastServiceEngineHours`, `layUpYearIndex`), and `calibrationOverdue` handles year rollover via ordinals (`calibration.ts:202-230`). But a laid-up planter never un-lays (PP4-07) and a leased planter never returns (PP4-05), so a second cycle is not equivalent for those paths. Guard paths fail safely per stage 12, with the listed exceptions.

Linked findings: PP4-03, PP4-04, PP4-05, PP4-06, PP4-07, PP4-08, PP4-10.
