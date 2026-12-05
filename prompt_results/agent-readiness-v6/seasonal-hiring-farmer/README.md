# 87 — Seasonal-hiring farmer: audit index

- Prompt: `prompts/scenario-prompts/87-seasonal-hiring-farmer.md`
- Method: source-first static trace; **runtime not re-probed**. Claims labelled.
- Seed/ruleset/horizon: no run executed; 365-day horizon, single ruleset (README, committed-artifact).

## Verdict

**Partially functional.** Technical: seeded market, surge pricing, onboarding ramp (elapsed-day, consumed by chores/capacity/observation), Night wage accrual, payroll deadline/comp Night posting, and reserve tools are live; H-03 (ramp readout) is **resolved** as the prompt notes state. But market timing is caller-gameable (H-02 remains, plus caller `seasonPhase` override and reusable pool slots), and the Night emergency caller now exists yet discards the outcome's losses/cost (H-01 evolved, not closed).
Economic: **not established** (source-only).

| Stage | File | Gate |
|---|---|---|
| 1 Orientation | `01-orientation.md` | Partial |
| 2 Market timing | `02-market-timing.md` | Partial |
| 3 Onboarding | `03-onboarding.md` | Functional (resolved H-03) |
| 4 Morale/retention | `04-morale-retention.md` | Partial |
| 5 Payroll | `05-payroll.md` | Partial/Functional |
| 6 Emergencies | `06-emergencies.md` | Partial (Night ineffective) |
| 7 Profit | `07-profit.md` | Partial |

Top: H-01 (High, evolved), H-02 (High, still open + extensions). Detail: `findings-and-fixes.md`; trail: `verification.md`.
