# Stage 12 — Economics, profit, invariants and repeatability

**Verdict: Not established (source-only).** The economic plumbing is present and the guard paths are fail-safe, but no fixed-seed 365-day season was executed (no probe authorised). Technical support and economic viability are reported separately.

## Evidence matrix

| Criterion | Evidence (source-verified) | Result |
|---|---|---|
| **Exposed** | `pay_payroll`, `hire_worker`, `set_workers_comp`, `pay_bonus`, `score`/`get_observation` outputs | Pass |
| **Reachable** | Wages only payable from accrued `wagesPayableCents`; band enforced at hire/bonus; guard gates return original state | Pass |
| **Executed** | Night `settleWorkerPay`, `payrollPenaltyCents`, workers-comp premium/claims, ledger posting | Pass |
| **Effective** | Cash/NAV consume persisted payroll, owed wages and comp; `scoreFarmRun` includes liabilities | Pass (source only) |
| **Observable** | Payroll due day/penalty, wages payable, morale band, resignation risk exposed | Pass |
| **Durable** | State invariants + snapshot hashing cover worker fields; 365-day replay not run | Not proven |

## Economic reconciliation (source arithmetic — not a profit claim)

- **Base wage:** operator band `machinery` = 1800–3200¢/h. An 8 h day costs 14,400–25,600¢; a 12 h day with 4 h at 1.5× costs `8w + 4·1.5w = 14w` = 25,200–44,800¢.
- **Overtime band:** hours bounded by `shiftHours × 1.5`; overtime paid at `overtimeMultiplier` 1.5 (`updateWorkerDay`, `TASK_OVERTIME_MULTIPLIER`). A 12 h-shift operator is capped at 18 h/day; the `MAX_DAILY_WORKED_HOURS` 24 ceiling is the outer guard.
- **Hiring:** `hiringCostCents` = 5000 × `hireSurgeMultiplier(seasonPhase)` × peak low-reliability upcharge; one-time ledger debit.
- **Payroll penalty:** `(1.02)^overdueDays − 1` applied to payable wages in `payrollPenaltyCents`.
- **Workers comp:** 6% premium on the covered share of payroll (`WORKERS_COMP_PREMIUM_RATE`), plus Night claim costs capped by `workersCompFarmCostCents` when covered (min 5000) and full when not covered.
- **Losses:** no-show pauses without paying hours never worked; injury/illness removes availability; quit removes a hired operator.
- **Net:** profitability depends on work actually completed and crop/haul settlement, which is outside this operator-only audit. Nothing in source establishes operator profitability per acre or per hour.

## Invariants and repeatability

- `assertStateInvariants` runs `assertLabourWorkers` (skill 0.3–2, shift (0,12], fatigue 0–100, wage safe non-negative integer) and worker-seam bounds (reliability/noShow 0–1); it does **not** band-check wage (OPE-08).
- Certs, skill, fatigue, performance and comp flags persist on `WorkerState` / `WorkerSeamState` and survive snapshots by construction; a second 365-day season would read the persisted state.
- **Not proven at runtime:** no fixed-seed 365-day dispatcher run, no second-season replay, and no guard-path stress run were executed in this audit.

## Findings

- **OPE-08 (Low)** — invariant does not enforce the wage band.
- **Repeatability is unproven.** Guard paths are fail-safe by source inspection (rejected binds return the input state and post no ledger lines), but a deterministic end-to-end season must be run to establish technical repeatability and economic viability.
