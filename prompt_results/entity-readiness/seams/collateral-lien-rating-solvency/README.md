# Collateral-lien-rating-solvency seam audit

Individual-entity audit of the three-entity seam at
`prompts/plan-prompt/seams-09-collateral-lien-rating-solvency.md`, re-derived
from current source on **2026-12-29**. No runtime dispatcher probe was
authorized or executed.

## Recorded probe design (not executed)

| Field | Value |
|---|---|
| Seed | `3` |
| Ruleset | `realism_v1` |
| Opening scenario | `standard` (canonical) |
| Horizon | 365 days / 1 crop year (day 1 → day 365) |
| Catalog | default run catalog bundle |

Recorded so a future authorized fixed-seed probe can be replayed; none of the
findings below depend on it.

## Verdict

**Fully functional (source + regression-tested)** — updated **2026-01-02**
after implementing every finding; the original audit verdict (2026-12-29) is
kept below for traceability.

- **Technical support: Fully functional.** Stages 1 (pledge authority),
  2 (sale gate), 3 (rating event) and 5 (solvency) hold. Stage 4 (borrowing
  base) is now complete: every draw path (tool, Night auto-draw, term-loan
  auto-borrow, rollover restore) consults the credit rating (F2), and the C
  band prices strictly worse than A/B on limit and spread while D carries its
  own rate premium (F3). The zero-line "at the line" edge is closed (F4).
- **Economic result: Not verified.** No fixed-seed public-dispatcher probe was
  run; no claim is made about realized profits, cash or NAV from this seam.

## Stage matrix

| Stage | Gate outcome | Evidence class | Key finding |
|---|---|---|---|
| 1. Pledge authority | Fully functional (source) | source-verified | none |
| 2. Sale gate | Fully functional (source) | source-verified | F1 closed |
| 3. Rating event | Fully functional (source) | source-verified | rating persisted once |
| 4. Borrowing base | Fully functional (source + regression-tested) | source-verified | F2, F3, F4 closed |
| 5. Solvency | Fully functional (source) | source-verified | no free cash |

## Findings

| ID | Severity | Status | Summary |
|---|---|---|---|
| F1 | High | **Closed** in current source | `deliver_to_coop` and `donate` now call `lotSettlementGuard`, which invokes `lienSaleGuard`. |
| F2 | High | **Implemented and verified** (2026-01-02) | D-rated farms now lose all operating-line draw headroom across the tool, Night auto-draw, term-loan auto-borrow and rollover restore. |
| F3 | Medium | **Implemented and verified** (2026-01-02) | `LENDER_BAND_TERMS.STABLE` now differs from STRONG on both limit and spread; D carries an explicit rate premium above C. |
| F4 | Low | **Implemented and verified** (2026-01-02) | "At the line" predicates now require `operatingLineCents > 0` (distress fee, `persistent_negative_cash`, forced-window and payment-failure promotion). |

See [findings-and-fixes.md](findings-and-fixes.md) for fixes and regression
scenarios, and its "Implementation status" section for the change log.

## Report contents

- [verification.md](verification.md) — account of the pass, symbol/anchor
  checks, evidence classes
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact fixes,
  positive and negative regression scenarios
- [stage-1-pledge-authority.md](stage-1-pledge-authority.md)
- [stage-2-sale-gate.md](stage-2-sale-gate.md)
- [stage-3-rating-event.md](stage-3-rating-event.md)
- [stage-4-borrowing-base.md](stage-4-borrowing-base.md)
- [stage-5-solvency.md](stage-5-solvency.md)

## Method

- Design docs read first: `README.md`, `CHANGELOG.md`, and all non-test
  Markdown under `lat.md/` (notably `lat.md/finance.md`,
  `lat.md/enterprise-economics.md`, `lat.md/scoring.md`,
  `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`).
- Source-first: every claim was re-derived from the current `src/` tree.
  Prior reports were not used to establish status.
- Evidence classes used: `source-verified` for all current claims. No
  `runtime-probed` or `committed-artifact` claim was relied on.
- Source-derived arithmetic can prove an impossibility; it cannot prove a
  dispatcher path succeeds. Stages marked "fully functional" mean all
  applicable source gates pass, not that a run passed.

