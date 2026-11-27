# Stage 12 — Profit, invariants and repeatability

**Gate result: Not verifiable.** The invariant/tick/ledger chain is source-verified and sound for the tank's machine state, but no fixed-seed dispatcher run was executed, so no 365-day reconciliation, second-year persistence check, or tank-level profitability claim can be made. Source arithmetic does establish two structural gaps: the cooler-failure event reaches only 2% of years, and the tank machine contributes no milk economics.

## Evidence matrix

| Claim | Label | Exact source symbol (file:line) | Gate |
|---|---|---|---|
| `runTick` advances clock, runs canonical systems, asserts invariants | source-verified | `src/farmbench/engine/tick.ts:80-105`; order `:26-43` | Settled, Durable |
| `postLedgerEntry` rejects unbalanced postings | source-verified | `src/farmbench/engine/ledger.ts:132-157` | Settled |
| `assertStateInvariants` checks machine id uniqueness, ledger/cash equality, non-negative sweeps | source-verified | `src/farmbench/engine/state/invariants.ts` (hub); `invariants-livestock.ts:262-273` | Settled |
| `scoreFarmRun` counts machinery resale in NAV; dual bases | source-verified | `src/farmbench/engine/scoring.ts:461-462`, `:1177`; `computeNav`/`forcedLiquidationNav` | Settled |
| Year-boundary persistence: `layUpYearIndex`, `coldExposureCount`, `availableYearIndex/Day` | source-verified | `machinery-system.ts:1002-1004,1098-1117`; `machinery.ts:426-462` | Durable |
| Fixed-seed 365-day reconciliation including this tank | **not re-probed** | no dispatcher execution performed; generic reference artifact is `committed-artifact` only | Not verifiable |
| Second-year temperature/condition/service-history persistence | **not re-probed** | source shows fields persist; no runtime comparison | Not verifiable |
| Tank-attributable profitability | **not verifiable** | no source path from tank asset to milk revenue; no runtime probe | Fails / Not verifiable |

## Full trace

**Public tool / exact schema.** No tool performs a "year close" for the tank; reconciliation is an engine concern. Tools used in a hypothetical cycle: `buy_machine`/`lease_machine`, `configure_machine`, `schedule_maintenance`, `repair_machine`, `lay_up_machine`, `manage_dairy`, `manage_livestock action=collect`, `sell_product milk`, `sell_machine`/auction. Schemas documented in stages 1–11.

**Registration / availability predicate.** All single-registered (`registry.ts:380-441`); phase gates M/A/E for mutations, `*` for reads. No duplicate/shadow entries.

**Handler.** Handlers mutate state through `applyEffects`/`postLedgerEntry` with cash recomputed from the ledger; rejected calls return unchanged state (stages 1–11).

**Engine mutation.** Tick order: `clock → climate → events → scheduler → agronomy → livestock → apiary → aquaculture → machinery → labor → markets → supplyShocks → competitors → finance → scoring → observation` (`tick.ts:26-43`). Dairy cooling mutates during `livestock`; wear/lay-up during `machinery`; rent during `finance`. The tank machine therefore never co-varies with milk inside a tick.

**Scheduler / Night caller.** Night at phase `night`: `createMachinerySystem` calls `runScheduledMaintenance`, `applyMachineOdometer`, `applyMachineLayUp`, `applyMachineColdExposure` (`machinery-system.ts:301-309`); `machineryLeaseNight` settles rent (`obligations-night.ts:335-382`); livestock night performs full dump (`livestock-tick.ts:1153`).

**Persisted state + invariants.** Machine condition/hours/resale/lay-up/service stamps and herd temperature/cooler/product units persist to snapshots (`persistence.md`, `runTick` validation). `assertStateInvariants` runs every tick and on persisted reads (`invariants.md`).

**Observation / alert.** `buildObservation` publishes herd tank/cooler state (with wrong binary dump share) and machinery status; alerts for warm tank and breakdown exist.

**Ledger / NAV settlement.** All cash movements are balanced postings; `scoreFarmRun` reads cash and `machinery.resaleValueCents` into NAV. No `losses` posting for dumped milk (BT-04); no lease liability for machinery leases (BT-03).

**Evidence class:** `source-verified` for code; `committed-artifact` for the published reference baseline; **no `runtime-probed` evidence**.

## Findings

- **BT-01 (Critical)** — no source path from the tank asset to milk revenue, so a tank-attributable profit cannot be computed even in principle with the current model.
- **BT-04 (High)** — foregone milk from a dump is invisible to the ledger, so a reconciliation cannot attribute the loss.
- **BT-03 (High)** — leased tank has no return, so a multi-year reconciliation would overstate fleet continuity and omit a disposal.
- **BT-13 (Medium)** — service history does not auto-trigger at 100 h/500 km, weakening repeatability of the maintenance cycle.
- **BT-05 (High)** — maintenance cost quote ≠ night charge, so a 365-day cash reconciliation from tool-visible quotes will not match the ledger.

## Regression scenarios

| Finding | Positive scenario | Negative scenario |
|---|---|---|
| Repeatability | Two consecutive 365-day seeded runs: tank condition, `layUpYearIndex`, cooler service stamps and service history carry into year 2; the same actions remain reachable. | Current: fields persist in source, but no runtime proof exists; do not claim success. |
| BT-04 | A season with one forced cooler failure reconciles: shipped milk cash minus purchase, service, repair, lay-up and a posted dump loss equals recorded profit delta. | Current: dump loss never posted, so reconciliation cannot close. |
| BT-05 | Sum of tool-quoted maintenance costs equals ledger `repairs` debits for those nights. | Current: quoted 56,000¢ vs debited 122,000¢+ at condition 95. |
| Economics | A profitable tank-attributable counterfactual (tank present vs absent) is published on seed 3. | Current: no such lane exists; generic scripted-year profitability does not establish it. |
