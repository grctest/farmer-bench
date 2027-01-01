# 07 — Profit

**Post-remediation status (2026-12-31): Fully functional (technical); economics
re-derived below.** HWD-02, HWD-03 and HWD-04 are implemented and verified; no
365-day probe was run.

**Pre-remediation snapshot (2026-12-29): Not viable as a standalone 365-day strategy on the opening
scenario (source-derived).** Every muster posts a real cash cost; the returns are
information (weigh), a +1-health care task (trim), a temporary health bump plus
a withdrawal block (drench), and cold-chain protection (no direct revenue). The
drench leg is unlicensed for the opening layer flock and has no production
effect without a paddock parasite load (HWD-04); the weigh leg changes book
value by at most ±3 %; the cold chain has no recovery path (HWD-03).

Evidence snapshot: 2026-12-29, source-only. No runtime probe, no seed-1 run.

## Cost side (published prices)

| Item | Cents | Hours | Source |
|---|---:|---:|---|
| `hoof_trim` session | 3,000 | 4 | `HERD_WORK_KINDS.hoof_trim` |
| `weigh` session | 1,500 | 2 | `HERD_WORK_KINDS.weigh` |
| `drench` session | 2,000 | 3 | `HERD_WORK_KINDS.drench` |
| chore overtime (after 8 direct chores/herd/phase) | 2 h × loaded wage | — | `herdChoreOvertimeCostCents` |
| vaccination (if used to test the cold chain) | 2,500 (diagnostic) / care-task cost | — | `HEALTH_TASKS.vaccinate` |

Charge mechanics: `postHerdWorkSessionCost` posts debit `labor` / credit `cash`
once-keyed `herdwork:<sessionId>` at completion; `recordDirectHerdChore` posts
the overtime debit once-keyed
`livestock-chore-overtime:<herd>:<phaseKey>:<count>`.

## Return side (what each action can buy)

- **Weigh.** The unweighed herd is already priced at `DEFAULT_CULL_WEIGHT_KG`.
  A weigh session writes `avgWeightKg = round(baseline · (0.97 + noise·0.06))`,
  so the sale value moves by at most ±3 % (a midpoint drift, not a step). The
  real value is reading true condition before a cull/auction decision and
  seeding `conditionScoreHistory`. For a 60-head layer flock worth 48,000 c, a
  ±3 % band is roughly ±1,440 c of book value, at a 1,500 c cost — a wash.
- **Hoof trim.** Records `foot_trim` care task (`healthDelta: 1` once per day).
  That is a tiny health effect that the daily tick recovers anyway.
- **Drench.** A targeted, rotated drench raises health by
  `round(0.95·2) = 2` and clears `fecEpg`, plus the `deworm` care task
  (`healthDelta: 1`). The only settlement that converts FEC burden into money
  is `parasiteLoadForHerd`, which returns a zero load when `state.paddocks` is
  empty or has no persisted `parasiteLoad`; the opening scenario has no
  paddocks. `wormer` is also refused on the opening `layer` flock with
  `PRODUCT_SPECIES_MISMATCH`. So a drench costs 2,000 c and buys ~3 temporary
  health points and a 48-tick (12-day) withdrawal that blocks every live-head
  outlet.
- **Cold chain.** Protecting vaccine efficacy has value only if the agent also
  runs a vaccination programme (`run_herd_diagnostic kind=vaccinate` costs
  2,500 c/head-visit, and the opening flock is a layer flock whose vaccination
  eligibility and disease hazard are part of the preventive-health persona, not
  this one). A breach is permanent (HWD-03).

## Ledger / NAV settlement

- Every accepted session cost posts once into the ledger (debit `labor`, credit
  `cash`); `finance.cashCents` is re-derived from the cash balance.
- Herd value (`valueCents`), `avgWeightKg`, condition and treatments are inside
  `computeNav`'s livestock bucket, so real weight/condition changes do move NAV
  through valuation.
- The `herd-work` seam itself adds no asset and no liability.
- Withdrawal blocks are enforced by `livestockSaleGate` in all seven live-head
  outlets before cash or head move; a blocked sale is a real economic cost (a
  missed market) but is recoverable after the ticks elapse.
- No year-boundary discontinuity: sessions keep `scheduledYearIndex` and
  `scheduledDay`; `herdWorkCompletionGate` compares absolute ordinals
  (`yearIndex*365 + day`), so a session booked in year 0 remains completable in
  year 1; the session id is re-derived from the current `clock.yearIndex`.

## Source-derived season arithmetic

If an agent played this persona for one 365-day season on the opening farm:

- Repeat `weigh` across 60 layers: ~1,500 c per session × any sane cadence, for
  a ±3 % reading of an already-published baseline.
- Repeat `hoof_trim`: 3,000 c per session for 1 health point/day.
- To make a drench meaningful the agent must first buy a ruminant herd (extra
  capital + feed) and create a paddock with a persisted `parasiteLoad` —
  costs outside this persona's edge. Within the persona, the drench decision is
  purely an expense.
- No revenue line in the `manage_herd_work` loop can pay for its own sessions.
  The realistic use is decision-support (weigh before cull, drench only on FEC
  direction after a paddock exists), not a profit engine.

This mirrors the preventive-herd-health finding that the adjacent programme is
economically negative; it is an arithmetic conclusion, not a measured run.

## Evidence matrix

| Check | Result | Evidence |
|---|---|---|
| Session costs post once to the ledger | Yes | `source-verified` |
| Cash re-derived from ledger | Yes | `source-verified` |
| Costs reconciled into completion payload | **No** — overtime only (HWD-02) | `source-verified` |
| Withdrawal blocks all sale outlets | Yes | `source-verified` |
| Weight/condition reach NAV via herd valuation | Yes | `source-verified` |
| A drench pays for itself on the opening farm | **No** (HWD-04) | `source-verified` |
| A weigh pays for itself | Marginal / information only | `source-verified` |
| Cold-chain protection pays for itself | Only with a separate vaccine programme | `source-verified` |
| Year-boundary sessions work | Yes (absolute ordinals) | `source-verified` |
| Fixed-seed 365-day season measured | Not probed | — |

## Findings

HWD-02 (Medium), HWD-03 (Medium), HWD-04 (Medium).
