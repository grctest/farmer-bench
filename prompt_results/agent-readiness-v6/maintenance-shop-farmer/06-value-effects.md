# Stage 6 - Value effects

Persona judges whether maintenance changes value honestly: one stable full-condition basis, condition applied once, shop versus dealer economics, and no NAV compounding from repeated low-condition repairs. Fixed setup: seed `42`, `realism_v1`, "standard diversified farm", 365-day horizon. Runtime **not re-probed**.

## The five authorities

| Helper | Source | Basis it uses |
| --- | --- | --- |
| `fullConditionValueCents` | `src/farmbench/engine/machinery.ts:536-538` -> `assetFullConditionValueCents` (`526-533`) | stamped `fullConditionValueCents`/`fullResaleValueCents`, else `resale*100/condition` |
| `withRecomputedResale` | `machinery.ts:594-607` | writes condition once, stamps the full basis, sets `resaleValueCents = realisticResaleValueCents` |
| `repairQuoteCents` | `machinery.ts:1078-1090` | `max(1, round(basis * gain / 100))` - basis is whatever the caller passes |
| `dealerRepairQuoteCents` | `machinery.ts:1098-1108` | `repairQuoteCents(resaleValueAtCondition(machine, condition), ...)` = `full * condition/100` (no haircut, no age) |
| `machineSaleQuoteCents` | `machinery.ts:1983-1988` | `realisticResaleValueCents(machine, condition, asOf)` - same NAV basis when `asOf` matches |

`realisticResaleValueCents` (`618-633`) applies condition once through `resaleValueAtCondition`, then `appraisalResaleCents` (`transaction-friction.ts:127-142`) subtracts engine-hour wear (up to 0.6), calendar age (up to 0.4) and the 0.25 haircut. Scoring sums `machine.resaleValueCents` (`scoring.ts:814-817`).

## Evidence matrix

| Gate | Evidence | Status | Source symbol | Class |
| --- | --- | --- | --- | --- |
| Stable basis | basis is stamped on every condition write and reused | pass | `withRecomputedResale` (`594-607`) | source-verified |
| Condition once | all condition writes route through `withRecomputedResale`; scoring reads the stored resale | pass | `applyMachineWear`, `repairMachine`, fire, cold | source-verified |
| One quote authority | `repairQuoteCents` is shared, but callers pass **different bases** | **fail** (MSH-16) | shop `325-328` vs `dealerRepairQuoteCents` | source-verified |
| Shop vs dealer economics | at condition `c`, shop costs `100/c` times the dealer quote for the same gain (2x at 50, 5x at 20); yard is half dealer + stocked part | asymmetric by design of the bases, no rationale | `openRepairJob` vs `machineRepairQuote` | source-verified |
| Sale quote = settlement | `get_machinery_status` publishes `machineSaleQuoteCents(machine)` (hours age) while `sell_machine` settles `machineSaleQuoteCents(machine, state.clock)` (calendar age) | **fail** (MSH-24) | `registry/machinery.ts:833,1530`; `machineAgeYears` (`1922-1928`) vs `machineAgeYearsAt` (`1937-...`) | source-verified |
| No NAV compounding | each repair gains ~`0.75 * gain` while charging `condition/100 * gain`, so every repair below ~75 condition is NAV-positive and repeats | **fail** (MSH-16) | arithmetic below | source-verified |
| Structure damage | pivot fire writes condition directly, leaving resale/NAV stale | **fail** (MSH-03) | `machinery-system.ts:1948-1963` vs `applyStructureConditionWrite` (`574-586`) | source-verified |

## Arithmetic (source-derived, not runtime)

Ignore hours/age for readability; `V` = full-condition value, `g` = condition gain, `c` = condition before repair.

- **Dealer repair**: charge `V * c/100 * g/100`; NAV gain `0.75 * V * g/100`. Net `= V*g/100 * (0.75 - c/100)`. Positive for `c < 75`.
- **One big repair from 0**: `c = 0` -> charge floors at 1 cent (`1083-1086`); gain 100 -> NAV gain `0.75 V`.
- **Shop job**: charge `V * g/100` (no condition factor); NAV gain `0.75 V g/100`. Net `= -0.25 V g/100`: the shop is always NAV-negative, and at low condition it is several times the dealer price.
- **Repeated cycles**: after wear brings condition back down, the next repair is again charged at the lower condition while restoring the higher NAV, so the subsidy repeats; it is bounded per cycle by the 20-point shop cap or the 100-point repair cap but not across cycles.

## Trace - canonical write

1. `repairMachine(machine, gain, cost)` returns `{ machine: withRecomputedResale(machine, condition + gain), costCents }` (`machinery.ts:501-510`).
2. `withRecomputedResale` clamps 0..100, stamps `fullConditionValueCents`, and writes `resaleValueCents = realisticResaleValueCents(machine, bounded)` (`594-607`).
3. `realisticResaleValueCents` returns 0 for leased machines (no NAV mint on leased kit), and otherwise `appraisalResaleCents({appraisalCents: resaleValueAtCondition(...), engineHours, ageYears, haircutPct: 0.25})`.
4. Scoring reads the stored resale, so NAV moves exactly with the condition write (once).
5. The dealer repair charge is derived from a *different* projection of the same asset (`resaleValueAtCondition`, no haircut/age), so charge and NAV gain cannot agree.

## Findings

- **MSH-16 (Critical)** - repair charge basis below NAV basis; repeats while condition stays under ~75.
- **MSH-24 (Medium)** - published sale quote uses the hours age proxy while settlement uses the calendar age, so the quote the agent sees can exceed what `sell_machine` pays.
- **MSH-03 (Medium)** - pivot-fire structure damage bypasses the canonical structure write, so structure NAV stays at pre-fire value.
