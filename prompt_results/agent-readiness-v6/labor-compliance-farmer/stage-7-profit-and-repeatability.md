# Stage 7 — Profit and repeatability

**Goal:** complete on-time filings, PPE purchase, payroll and a second annual cycle within the horizon; verify penalties/injuries and compliance costs reach cash or NAV; separate technical support from economic viability.

**Stage status: Partially functional.** The cost path reaches cash/NAV and the technology is repeatable in source, but the penalty accrual defect (F-01) makes the "paperwork-clean" edge economically trivial/asymmetric, and no fixed-seed 365-day persona run was executed.

> **Post-remediation (2026-12-31): Technically fully functional.** The F-01 accrual defect is fixed (unfiled obligations now accrue to the same published cap as a late filing), and the follow-up/filing preview mismatches (F-02, F-04) are fixed. Economic viability was not re-probed with a 365-day persona run. The original audit text is preserved above.

## Cost / NAV reach (source-verified)

| Event | Ledger | NAV effect | Symbol |
|---|---|---|---|
| On-time filing | none | none | `fileLabourFiling` 326-345 |
| Late filing (immediate) | `fines` debit / `cash` credit | NAV falls by the penalty | `compliancePenaltyCents`; `postLedgerEntry` |
| Unfiled obligation (Night) | `fines` / `cash` (once then frozen — F-01) | NAV falls by the charged amount | `advanceLabourComplianceNight` 436-448 |
| PPE purchase | `equipment` debit / `cash` credit | cash falls by the cost; `equipment` is not a NAV bucket (`navAssetTotalCents`, `scoring.ts:1495-1518`), so PPE is a net NAV cost | `buyPPE` 529-560 |
| Payroll payment | `labor` / `cash` | operating expense / cash | `labor-payroll.ts:121-133` |
| Workers-comp premium | `insurance` / `cash` | expense / cash | `labor-payroll.ts:134-148` |
| Payroll late penalty | `fines` / `cash` | NAV falls by the incremental penalty | `payrollPenaltyNight` 110-120 |
| Injury claim | `insurance` / `cash` (covered = 5,000c deductible; uncovered = full schedule) | expense / cash; `WORKER_COMP_CLAIM` notice | `labor-system.ts:1061-1112`; `workersCompClaimCents`/`workersCompFarmCostCents` |
| Safety incident (not used by rollInjury) | `professional_fees` / cash + payable | 5,000c | `recordSafetyIncident` (`safety.ts:159`) |
| Time lost to injury | removed from scheduling, wages still payable (`workerAvailable`) | capacity loss | `labor.ts:520-532` |

`state.finance.cashCents` is always recomputed from the ledger and guarded (`invariants.ts:286`), so no compliance cost is minted or lost.

## Economic result

- **No persona profitability proof.** The only committed 365-day artifact (`docs/reference/scripted-year-baseline.json`, `driver: scripted_farm_year`, `ruleset: standard`, `days: 365`, `years: 1`, `seeds: [1,2,3]`, `scenarioSeed: 1`) reports `profitable: false` on all three seeds: profit `-23,045,970` / `-27,508,202` / `-16,597,981` cents (opening NAV 35,110,638c). That driver is a scripted reference, not this persona; it cannot establish persona profitability either way (`committed-artifact`).
- **Source arithmetic (the native compliance edge):** the maximum annual filing-penalty exposure is `45,000 + 50,000 + 60,000 = 155,000` cents, and the compliant person pays `0` of it. PPE is an optional few-thousand-cent spend (e.g. one respirator 4,500c; five respirators 22,500c). So the max theoretical edge from "paperwork-clean" is ~155,000c/year against a 35M-cent opening NAV and ~16–27M-cent reference deficits. On those numbers the compliance edge is immaterial to profitability.
- **The exploit makes the edge negative:** under F-01 a farmer who never files and never buys PPE pays nothing; if the seam is created, never filing costs `1,500 + 2,000 + 2,000 = 5,500c` total, versus up to `155,000c` for late filing. A rational agent is incentivised to ignore filings entirely. This is the economic result of the current source: **not viable as an edge** (`source-verified` arithmetic; not runtime-probed).
- No injury or fatality is modelled for the owner; hired-hand injury rolls are seeded and Night-only, and no fixed-seed probe was run to measure realised injury counts or avoided claims.

## Repeatability / second annual cycle

| Check | Result | Class |
|---|---|---|
| Annual uniqueness is `(filingId, yearIndex)` — a new year can file again | pass | source-verified |
| Record id and obligation marker are year-scoped | pass (`LABOURFILING-<year>-<id>`, `labour_filing_unfiled:<year>:<id>`) | source-verified |
| Follow-up loop scoped to the record's own year | **fail** — F-02 re-charges a year-0 one-day-late record in year 1 | source-verified |
| 365-day season covers only year 0 (`clock.yearIndex = 0`) | a second annual cycle needs a horizon > 365 days; the engine supports it (`docs/reference/consequence-wheat-730d-baseline.json`), but no labour-compliance evidence exists at 730 days | source-verified / committed-artifact |
| Determinism of the loop | seeded draws only in the injury roll (`uniform(seed,'labor',...)`); costs are deterministic | source-verified |
| No fixed-seed public-dispatcher probe executed | not probed | — |

## Technical support vs economic viability (separated)

- **Technical support: Partially functional.** All the mechanisms exist and are wired: filing (with annual uniqueness, due-day pricing, capped immediate penalty, non-destructive rejection), Night follow-up and unfiled obligation charges, PPE purchase and coverage-scaled hazard reduction, payroll accrual/settlement/deadline/penalty/premium, observations and invariants. The break is in the penalty-accrual economics (F-01) plus the boundary/observability defects F-02/F-03.
- **Economic viability: not demonstrated / currently negative as a strategy.** No persona run exists; source arithmetic shows the edge is small and, because of F-01, inverted.

## Evidence matrix

| Check | Result | Class |
|---|---|---|
| Compliance costs reach cash/NAV once and reconcile | pass | source-verified |
| On-time filing path costs zero and is repeatable per year | pass (year-scoped) | source-verified |
| Second annual cycle works within the 365-day horizon | **not possible in 365 days** — needs a >365-day horizon; year-1 boundary is safe for filing, defective for follow-up (F-02) | source-verified |
| Persona profitability | **not established**; committed reference is unprofitable on all 3 seeds and is not this persona | committed-artifact |
| Technical support | Partially functional (F-01 High, F-02/F-03 Medium, F-04/F-05/F-06 Low) | source-verified |
| Runtime probe | not run | — |
