# 7 — Profit (prompt 70)

**Verdict: Not established** (source-verified arithmetic; runtime not re-probed).
Technical support and economics are reported separately per §6: the loop is
technically live (stages 2–6), but in-horizon profitability of this persona is
**not** demonstrated and is arithmetically impossible for late protocols.

Costs (all cash-out, ledger `veterinary`/`cash`): sync 26000–38000¢ per
attempt; embryo transfer 250000¢ per attempt at 0.5 success (expected 500000¢
per resulting pregnancy, before gestation loss). Success adds head only at
calving (stage 6).

Terminal NAV: `livestockNavValueCents`
(`engine/zone-observability.ts:306`) rescales opening herd value by
head/health/condition ratios — **pregnancy status contributes nothing**.
Therefore, source-derived impossibility: any cow protocol resolving after
day 82 (ewe after day 218), and any embryo transfer after the same cut-offs,
leaves terminal NAV strictly lower by the fee with no offsetting asset inside
the 365-day horizon. Inside the cut-off, payoff depends on the calf's
head-ratio effect (capped 1.5×) versus fees, which cannot be settled without a
run — none was performed. Generic reference profitability (README:
scripted driver unprofitable on seeds 1–3, **committed-artifact**) proves
nothing for this persona and is not used as evidence.

Repeatability: a second protocol is bookable after completion (one-incomplete
guard), subject to the lifetime 8-record cap (AR-05) which bounds failed-cycle
retries within one season. Guard paths (wrong species, not ready, insufficient
funds, unknown herd/protocol) are non-destructive and return pre-call state.
