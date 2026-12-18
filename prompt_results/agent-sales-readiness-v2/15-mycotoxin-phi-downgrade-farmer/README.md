# Mycotoxin, PHI and grade downgrade — agent-readiness audit

Lens: **wet held grain and harvest inside a spray interval force sample grade and
residue penalties**. Persona: an AI agent running one fixed-seed 365-day season
through the public tool surface, respecting pre-harvest intervals, avoiding wet
holding, and checking that a downgrade or residue flag changes the grade, the
buyer's acceptance and the cash received. No live model provider was invoked.

Method: every documented mechanic was treated as suspect until a live caller and a
real cash, receivable, NAV or buyer-standing effect was traced. Evidence here is
`source-verified` (file#symbol plus its live-caller chain), `committed-artifact`
(the seed-3 reference lens), or `fixed-input probe` (pure engine functions run
with fixed inputs; no simulation, no test suite).

**Verdict: READY-WITH-GAPS.** The narrow loop does transmit value end to end:
a harvest inside a spray interval stamps the lot `sample` and a `spray_label`
violation, wet holding raises a persisted mycotoxin index that the sale-grade gate
converts to `sample`, `GRADE_DISCOUNTS` prices that downgrade at spot, elevator,
direct and Night limit fills, a failed residue screen rejects the sale with a
30,000-cent fine and a buyer-standing hit, and incomplete traceability refuses the
shared consumption outlets. The gaps are real but narrower: a PHI violation can
*improve* a lot's grade, the mycotoxin number an agent reads in the observation is
derived four different ways and can hide (or invent) a sample downgrade, and a
failed residue screen is a permanent, remedy-less lot brick.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Wet-held lots and holds are readable; no PHI countdown; two prices per lot row. |
| 2 | PHI breach | [02-phi-breach.md](02-phi-breach.md) | In-interval harvest grades `sample` + violation, but can *upgrade* a worse lot. |
| 3 | Mycotoxin risk | [03-mycotoxin-risk.md](03-mycotoxin-risk.md) | Live into settlement, but four derivations disagree (probes). |
| 4 | Grade downgrade | [04-grade-downgrade.md](04-grade-downgrade.md) | Canonical table prices it, but the book-value cap can absorb it. |
| 5 | Traceability | [05-traceability.md](05-traceability.md) | Hard refusal on shared outlets; elevator path never checks it. |
| 6 | Residue test | [06-residue-test.md](06-residue-test.md) | Exposed, rejects and fines; failure is write-once with no cure. |
| 7 | Avoidance payoff | [07-avoidance-payoff.md](07-avoidance-payoff.md) | Penalty is real money (67,000c probe) but not always binding. |
| 8 | Settlement and evidence | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) | Cash, NAV and standing all land; no committed seed-1 probe. |

See [findings-and-fixes.md](findings-and-fixes.md) for the severity-ranked list.

## Top findings

1. **M-01 (High)** `applyHarvestCompletion` forces `sample` on a PHI breach with a
   flat ternary, so a sprout-, heat-, smoke-damaged or C-grade lot is *upgraded*
   by the violation (`sample` = 15% vs 25–60% for those grades).
2. **M-02 (High)** The mycotoxin index has no single authority: the saleable-lot
   observation ignores lot temperature, catalog profile, aeration equilibrium and
   co-storage mates that the sale-grade gate uses. Fixed-input probes show both a
   hidden sample downgrade (oats) and a false alarm (corn).
3. **M-03 (High)** A failed residue screen is persisted forever
   (`residueTestResult` is write-once), `RESIDUE_REJECTED` names no enabling tool,
   and `cancel_residue_test` only returns `ALREADY_TESTED`; the lot is bricked.

## Evidence labels

- **source-verified** — read in this checkout, with the caller chain named.
- **committed-artifact** — the seed-3 counterfactual lens in
  `docs/reference/scripted-year-baseline.json`.
- **fixed-input probe** — a pure engine function executed with fixed inputs; the
  exact command and output are quoted in the stage document.
- **runtime-probed (season)** — none: the operator forbids the test suite and a
  365-day dispatcher probe is compute-heavy, so no season-level probe was run.
