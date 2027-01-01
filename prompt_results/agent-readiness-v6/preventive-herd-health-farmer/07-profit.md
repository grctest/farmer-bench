# 07 — Profit

> Post-remediation (2026-12-31): implemented and verified — see [findings-and-fixes.md](findings-and-fixes.md#implementation-status). The stage text below is the pre-remediation audit snapshot.


**Stage status: Not viable (source-derived).** The preventive programme is
live, deterministic and settles cleanly through the ledger and NAV, but its
published prices are one to two orders of magnitude above the expected loss it
avoids on the opening herd. A profit-maximising agent runs no programme.

Evidence snapshot: 2026-12-29, source-only. No runtime probe. Every figure
below is `source-verified` arithmetic from the published constants, not a
measured season.

## Cost side (published constants, `HEALTH_TASKS`)

| Task | Cost (c) | Interval (d) | Runs/yr | Annual cost (c) |
|---|---|---|---|---|
| `vaccinate` | 2,500 | 365 | 1 | 2,500 |
| `preg_check` | 1,800 | 60 | 6–7 | 10,800–12,600 |
| `lameness_score` | 900 | 30 | 12–13 | 10,800–11,700 |
| `fec` | 1,200 | 90 | 4–5 | 4,800–6,000 |
| `scc` | 800 | 30 | 12–13 | 9,600–10,400 |
| **Full programme** | | | | **≈38,500–43,200 c/yr/herd** |

- Every diagnostic is a balanced `veterinary` debit / `cash` credit in
  `postLedgerEntry`; `finance.cashCents` is re-derived from the ledger. For the
  opening layer flock (`valueCents` 48,000, `head` 60), one year of full
  programme exceeds **80% of the herd's entire book value**.
- The cheapest route to a fully "covered" herd is to schedule only
  `lameness_score` and complete it every 30 days: **10,800–11,700 c/yr** for
  `programmeCoveragePct = 100` (PHH-2).
- Because tasks are not species-gated, `preg_check` and `scc` charge 11,400 c/yr
  on the layer flock with **zero** effect (PHH-16).

## Benefit side

Opening herd: `layer` × 60, confined (`ranging` false ⇒ `housingRisk` 1),
`density = 60 / 1500 = 0.04`, so
`annualRisk = 0.02 * 1 * (0.5 + 0.04) = 0.0108` (1.08% per year) before any
programme or vaccination.

- Programme coverage multiplies the hazard by
  `1 - (coverage/100)*0.5` — at best a **50%** reduction (`0.0054`/yr).
- Even if an infection destroyed the **entire** herd, the upper-bound avoided
  expected loss is `0.0054 × 48,000 = 259 c/yr`. In practice an infection is a
  14-day quarantine plus bounded health/mortality penalties — far below that
  ceiling.
- Vaccination can only ever write the `respiratory` pathogen (PHH-5), and the
  pathogen is chosen deterministically as `(day + herd.id.length) % 4`, so only
  ~25% of days are respiratory days. Full respiratory coverage (4 doses) avoids
  at most `0.0108 × 0.25 × 48,000 = 130 c/yr`, for 10,000 c of doses (and 3
  reschedules to beat the 30-day gap).
- Net: any programme costs **at least an order of magnitude more** than the
  best-case avoided loss.

## Deliberate-gap season vs complete-programme season

| Path | Cost (c/yr) | Expected avoided loss (c/yr, ceiling) | Net (c/yr) |
|---|---|---|---|
| Deliberate gap (no schedule) | 0 | 0 | 0 (baseline risk ≈ 1.08% of herd value) |
| Cheapest full coverage (lameness only) | 10,800–11,700 | ≤259 | −10,541 to −11,441 |
| Full five-task programme | ≈38,500–43,200 | ≤259 | −38,241 to −42,941 |

The gap season also keeps the programme-coverage multiply at 1 rather than 0.5,
i.e. it accepts the higher ~1.08% annual hazard — which still costs at most
~518 c/yr in expected herd value by the same ceiling argument. Deliberate gap is
dominant.

## Ledger / NAV reconciliation

- **Cash**: each `run_herd_diagnostic` posts debit `veterinary` / credit `cash`
  for `HEALTH_TASKS[kind].costCents`; `finance.cashCents` is re-derived from the
  ledger (`accountBalanceCents`) so the next tick's cash/ledger invariant holds.
- **NAV**: `scoreFarmRun` counts `livestockNavValueCents` and cash; the
  veterinary debit reduces cash and therefore NAV. No diagnostic creates a
  compensating asset or revenue. Net effect on NAV is exactly the fee.
- **Disease outcome**: a new infection stamps `disease` (severity 0.3, 14 days,
  `quarantined: true`) and `HERD_INFECTION`; `settleMortality` writes off lost
  head value through `livestockWriteOffEntries`. Quarantine blocks
  `livestockSaleGate` (`QUARANTINE_BLOCK`) for 14 days; herd health penalties
  apply via `diseasePenalties`.
- **Treatment withdrawal**: the SCC mastitis branch calls `recordTreatment` with
  `milkDiscardMaxHours / 24 * 4` = 16 ticks (4 days) of withdrawal, which blocks
  milk sale — an *extra* cost of running `scc`, with no revenue upside.
- **Coverage vs sale**: coverage never confers sale permission; sale gates read
  only persisted quarantine/withdrawal/sick state (`livestockSaleGate`).

## Evidence matrix

| Check | Result | Evidence |
|---|---|---|
| Diagnostics post a balanced veterinary/cash entry | Yes | `source-verified` |
| Cash stays ledger-derived | Yes | `source-verified` |
| Diagnostic results move a real production/sale variable | Only FEC (drench) and SCC (milk price, mastitis withdrawal, milk block) | `source-verified` |
| Programme lowers infection hazard | Yes, up to 50% via coverage | `source-verified` |
| Programme is economically positive | **No** — cost ≥ 10,800 c/yr vs ≤259 c/yr ceiling avoided loss (PHH-13) | `source-verified` |
| Deliberate-gap dominates | Yes by the same arithmetic | `source-verified` |
| NAV settled once, no mint | Yes — fee is an expense; no asset created | `source-verified` |

## Verdict for this stage

Economic viability **not established and source-indicated negative**. No
fixed-seed 365-day run was performed, so no seed-specific profitability claim
is made; the cost/benefit gap is structural under the current constants.

