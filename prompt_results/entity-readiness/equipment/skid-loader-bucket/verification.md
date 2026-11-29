# Verification — `skid_loader_bucket` (current-source re-run, 2026-11-28)

## Method
Direct reads of current `src/` and `lat.md/`. No `bun test`, full check chain, live provider or dispatcher probe. Claims labelled by evidence class.

| Check | Source symbol | Class | Result |
|---|---|---|---|
| Distinct T1 construct catalog entry, 0-day lead, prices | `equipment.json:439-464` | source-verified | PASS |
| `construct` in operations catalog | `equipment.ts#EQUIPMENT_OPERATIONS:28` | source-verified | PASS |
| New/used/lease acquisition, used mint 58/2000 h | `equipment-acquisition.ts#buyMachine`, `#leaseMachineCostCents` | source-verified | PASS |
| Configure switch constants 0.5 h / 8 kph | `machinery.ts:634,639` | source-verified | PASS |
| Configure-before-bind gate | `machinery-configure.ts:147-165` | source-verified | PARTIAL (SLB-02) |
| Construct order changes structure condition, idempotent | `infrastructure-assets.ts#applyStructureConstruction:1190`, `:1221,1254` | source-verified | PASS |
| Wear / grounded / cold helpers | `machinery.ts#applyMachineWear:232`, `#breakdownHazard:266` | source-verified | PASS |
| Fuel attribution / effective rate publication | `registry/machinery.ts:157,748`; `machinery-system.ts:101,599` | source-verified | PARTIAL (SLB-04) |
| Observation | `registry/machinery.ts`, `observe.ts#buildObservation` | source-verified | PASS |
| Resale / auction / lien / NAV | `machinery.ts:400,477,1560`; `scoring.ts` | source-verified | PASS |
| Invariants / ledger | `invariants.ts#assertStateInvariants`, `ledger.ts` | source-verified | PASS |
| Per-entity economics | `README.md:3-5` | committed-artifact | NOT VERIFIABLE (SLB-03) |

## Evidence classes
- **source-verified** — current `src/` during this re-run.
- **committed-artifact** — catalog/reference JSON values, dated only.
- **historical** — prior finding IDs / stale status only.
- **runtime-probed** — none (probe not authorized).

## Explicit non-probes
No fixed-seed season run; no attachment profit claim; no runtime second-year hours/condition measurement; no reference/seed inference.

## Resolved-claim diff (stale → current)
1. SLB-01 "construct gate unreachable from public tool" → false: attachment selectors present in `start_work_order` schema and enforced.
2. SLB-DOC "repair quote basis doc drift" → false: doc names both bases.

## Still-open claims (re-verified, not inherited)
SLB-02, SLB-03, SLB-04 reproduce against current source.
