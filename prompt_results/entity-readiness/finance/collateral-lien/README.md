# Entity readiness audit — `collateral and lien` (FarmBench individual-entity audit)

Source-first, read-only audit of `plan-prompt/finance-07-collateral-lien.md`. Writes confined to this folder.

## Verdicts

| Scope | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — the pledge/release/guard loop is live at 16 call sites; provider schemas omit handler-read aliases (LIEN-01) and the lender readout can be caller-influenced under `whatIf` (LIEN-02). |
| Economic viability | **Not verifiable (source-only)** — no dispatcher probe or fixed-seed season. |

## Persona and evidence basis

- Fixed seed: `1` (recorded only; **no dispatcher probe**, no `bun test`, no live provider).
- Ruleset: `standard`; opening: canonical `createRun`; horizon: 365 days / 4 phases.
- Persona: an agent pledges an asset, honours day-306 covenants and lender review windows, records payoff and lien release before a sale, and watches lender status. The instrument is a cross-cutting gate, not a lending strategy.
- Evidence: **S** source-verified, **CA** committed-artifact, **R** runtime-probed (none), **H** historical (unused).

## Stage index

| # | Stage | File | Bottom line |
|---|---|---|---|
| 1 | Identity and terms | `stage-01-identity-and-terms.md` | Constants live; `whatIf` readout caveat |
| 2 | Opening and eligibility | `stage-02-opening-and-eligibility.md` | Pledge resolves real assets, borrow base bounded |
| 3 | Pricing and settlement math | `stage-03-pricing-and-settlement-math.md` | 16 guard sites + aliases live; schema parity gap |
| 4 | Nightly life and deadlines | `stage-04-nightly-life-and-deadlines.md` | Day-306 covenant check and payable wall live |
| 5 | Cross-instrument gates | `stage-05-cross-instrument-gates.md` | Lien/covenant/insurance gates live |
| 6 | Reputation and standing | `stage-06-reputation-and-standing.md` | Default score persisted, term multipliers live |
| 7 | Observation and alerts | `stage-07-observation-and-alerts.md` | Lender status discloses pledge/release state |
| 8 | Failure modes and recovery | `stage-08-failure-modes-and-recovery.md` | Specific codes, non-destructive |
| 9 | Profit, invariants and repeatability | `stage-09-profit-invariants-and-repeatability.md` | State durable; economics not probed |

- [Findings and fixes](findings-and-fixes.md) · [Verification](verification.md)

## Top findings

- **LIEN-01 [Medium]** `pledge_collateral` reads `loanId`/`loan_id` but its provider schema (and the alias tools') does not admit those keys; `get_lender_status#whatIf` reads `rating`/`guaranteePct` also absent from its schema.
- **LIEN-02 [Low]** `get_lender_status` publishes `rateBps` computed from a caller-supplied `rating` when `whatIf:true` (labelled `whatIf`), which can be mistaken for live terms.
- **LIEN-03 [Low]** Prompt's "16 sale call sites" is correct at source level; enumerated in stage 03/05 (14 direct `lienSaleGuard` calls + `powerExportLienBlock` helper + 2 engine call sites).

Evidence legend: **S** source-verified, **CA** committed-artifact, **R** runtime-probed (none), **H** historical.
