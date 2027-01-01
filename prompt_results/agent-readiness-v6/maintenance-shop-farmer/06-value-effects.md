# Stage 6 — Value effects

Persona question: do `fullConditionValueCents`, `withRecomputedResale`,
`repairQuoteCents`, `dealerRepairQuoteCents` and `machineSaleQuoteCents` share one
stable basis, apply condition exactly once, and prevent repeated low-condition
repairs from compounding NAV?

## Post-remediation status (2026-12-31)

**Stage verdict: Fully functional.** `openRepairJob` now quotes on
`dealerRepairQuoteCents` (MSH-16), and pivot-fire structure damage routes through
`applyStructureConditionWrite` with a once-key replay guard (MSH-37). Verified by
targeted tests.

### Pre-remediation audit snapshot (2026-12-29)

**Original stage verdict (superseded): Partially functional.** The machine value basis is now single and
stable, condition is applied once, and `withRecomputedResale` has live callers. But
the shop's `openRepairJob` bypasses the basis by quoting on
`fullConditionValueCents` (MSH-16), and pivot-fire structure damage bypasses
`applyStructureConditionWrite` (MSH-37), leaving a stale structure resale.

## Trace

| Element | Exact source | Evidence |
|---|---|---|
| Full basis | `engine/machinery.ts#fullConditionValueCents` → `assetFullConditionValueCents`: returns stamped `fullConditionValueCents`/`fullResaleValueCents`, else derives from `resaleValueCents * 100 / condition` | source-verified |
| Canonical write | `withRecomputedResale(machine, condition, asOf?)` clamps condition, stamps `fullConditionValueCents`, and sets `resaleValueCents = realisticResaleValueCents(machine, condition, asOf)` | source-verified |
| Realistic basis | `realisticResaleValueCents` = `appraisalResaleCents({appraisal: resaleValueAtCondition(condition), engineHours, ageYears, haircutPct: USED_MACHINE_SALE_HAIRCUT_PCT=0.25})`; `appraisalResaleCents` subtracts `min(0.6, hours/5000)` + `min(0.4, age*0.05)` then `× 0.75`. Leased kit returns 0. | source-verified |
| Condition once | `resaleValueAtCondition` applies `condition/100` to the full basis; `appraisalResaleCents` does not re-apply condition | source-verified |
| Repair quote primitives | `repairQuoteCents(basis, gain, express)` = `max(1, round(basis*gain/100))` × 1.5 if express | source-verified |
| Dealer quote | `dealerRepairQuoteCents(machine, gain, express)` uses `realisticResaleValueCents(machine, condition)` (or `resaleValueAtCondition` for leased) | source-verified |
| Shop quote | `openRepairJob` uses `repairQuoteCents(fullConditionValueCents(machine), gain, express)` — **wrong basis** (MSH-16) | source-verified |
| Sale quote | `machineSaleQuoteCents(machine, asOf?)` = `realisticResaleValueCents(machine, condition, asOf)` | source-verified |
| NAV | `engine/scoring.ts:863` sums `machine.resaleValueCents` into the machinery bucket; structures use `structure.resaleValueCents` (`scoring.ts:463,469`) | source-verified |
| Repair NAV gain | `repairValueGainCents` = `realisticResale(restored) − realisticResale(current)`; `repairNetNavCents` subtracts cost | source-verified |
| Live callers of `withRecomputedResale` | `applyMachineWear`, `repairMachine` (used by both shop and direct repair), `applyMachineFireDamage`, `buildStartingState` | source-verified |
| Structure write | `applyStructureConditionWrite` recomputes `resaleValueCents` and stamps `fullResaleValueCents`; used by storm/repair paths, **not** by `settlePivotFireExposure` (MSH-37) | source-verified |
| Compounding check | repeated low-condition repairs: each dealer repair adds `Δrealistic` and costs `realistic(c)*gain/100`; net gain shrinks monotonically as condition rises and reaches 0 at 100 — no unbounded compounding. Shop repairs are negative at every condition. | source-verified (arithmetic) |

## Source-derived arithmetic

Opening tractor `row_crop_tractor_150` (condition 55; 5,800 h; anchor 3,800,000c):

- full basis `F = round(3,800,000×100/55) = 6,909,091c`
- current realistic resale `= 6,909,091 × 0.55 × (1−0.6−0.25) × 0.75 = 427,500c`
- dealer quote for +20 condition `= 0.20 × 427,500 = 85,500c`
- shop quote for +20 condition `= 0.20 × 6,909,091 = 1,381,818c`
- NAV restored by +20 condition `= realistic(75) − realistic(55) = 155,455c`
- dealer net NAV `+69,955c`; shop net NAV `−1,226,363c` (16.2× the dealer price)

## Gate check

| Gate | Result | Note |
|---|---|---|
| Exposed | n/a | engine helpers. |
| Reachable | **Pass** | value helpers are called by wear/repair/fire/scenario. |
| Executed | **Pass (source)** | `withRecomputedResale` is the single write site for machine condition. |
| Effective | **Partial** | condition applied once for machines; shop quote ignores the carrying basis (MSH-16); pivot-fire structures leave stale resale (MSH-37). |
| Observable | **Pass** | `get_machinery_status`, `machineRepairQuote` (`valueGainCents`, `netNavCents`), `get_nav_breakdown`. |
| Settled | **Pass** | NAV reads the persisted `resaleValueCents`; repairs post balanced ledger entries. |
| Repeatable | **Pass** | no repair/NAV compounding loop. |

## Evidence matrix

| Check | Evidence class | Result |
|---|---|---|
| Stable full-condition basis stamped and used | source-verified | pass |
| Condition applied exactly once in sale/NAV | source-verified | pass |
| `withRecomputedResale` has live callers | source-verified | pass |
| Dealer quote == carrying-value scale | source-verified | pass |
| Shop quote == carrying-value scale | source-verified | **fail (MSH-16)** |
| NAV gap from repeated repairs bounded | source-verified | pass |
| Structure condition write uses canonical helper | source-verified | **fail for pivot fire (MSH-37)** |
| Runtime NAV / resale readout | runtime-probed | **not re-probed** |
