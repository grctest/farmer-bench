# Verification — `skid_loader_forks` (current-source re-run, 2026-11-28)

## Method
Direct reads of current `src/` and `lat.md/`. No `bun test`, full check chain, live provider or dispatcher probe.

| Check | Source symbol | Class | Result |
|---|---|---|---|
| Distinct T1 construct catalog entry, 0-day lead, prices | `equipment.json:493-518` | source-verified | PASS |
| `construct` in operations catalog | `equipment.ts#EQUIPMENT_OPERATIONS:28` | source-verified | PASS |
| New/used/lease acquisition, used mint 58/2000 h | `equipment-acquisition.ts#buyMachine`, `#leaseMachineCostCents` | source-verified | PASS |
| Configure switch constants | `machinery.ts:634,639` | source-verified | PASS |
| Configure-before-bind gate | `machinery-configure.ts:147-165` | source-verified | PARTIAL (FRK-02) |
| Construct order changes condition, idempotent | `infrastructure-assets.ts#applyStructureConstruction:1190,1221,1254` | source-verified | PASS |
| Wear / grounded / cold helpers | `machinery.ts:232,266` | source-verified | PASS |
| Fuel attribution / rate publication | `registry/machinery.ts:157,748`; `machinery-system.ts:101,599` | source-verified | PARTIAL (FRK-04) |
| Operation exposure vs framing | `equipment.json:510` (only `construct`) | source-verified | PARTIAL (FRK-05) |
| Resale / auction / lien / NAV | `machinery.ts:400,477,1560`; `scoring.ts` | source-verified | PASS |
| Invariants / ledger | `invariants.ts`, `ledger.ts` | source-verified | PASS |
| Per-entity economics | `README.md:3-5` | committed-artifact | NOT VERIFIABLE (FRK-03) |

## Evidence classes
- **source-verified** — current `src/` during this re-run.
- **committed-artifact** — catalog/reference JSON values, dated only.
- **historical** — prior finding IDs / stale status only.
- **runtime-probed** — none (probe not authorized).

## Explicit non-probes
No fixed-seed season run; no attachment profit claim; no runtime second-year hours/condition measurement; no reference/seed inference.

## Resolved-claim diff (stale → current)
1. FRK-01 "construct gate unreachable" → false: attachment selectors present and enforced.
2. FRK-DOC "repair quote basis doc drift" → false: doc names both bases.

## Still-open claims (re-verified, not inherited)
FRK-02, FRK-03, FRK-04, FRK-05 reproduce against current source.
