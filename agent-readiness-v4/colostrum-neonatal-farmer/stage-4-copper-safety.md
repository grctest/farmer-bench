# Stage 4 — Copper safety (v4, seed 1)

**Works (FX-03 still fixed).** `assessCopperPoisoning` (`src/farmbench/engine/livestock-nutrition.ts:420-535`) still commits real deaths, health loss, a vet bill via `recordTreatment`, and a 28-day/112-tick withdrawal (`:525-526`); sale/collect paths enforce `WITHDRAWAL_BLOCKED`. The constants remain marked provisional (`:61-74`).

**Still-open (CN-09).** The assessment is still only invoked inside the committing `mineralsFollowup` (`registry-livestock-followups.ts:541-546`); there is no `assess_copper_risk` read-only tool (repository symbol search), and no low-dose band was added — any positive `mineral-mix` dose to sheep still reports `poisoned: true`.

**Still-open (CN-10).** Withdrawal gating is enforced but not published as a dedicated observation alert. `src/farmbench/engine/care.ts:63,90` has a `health-withdrawal` duty and `src/farmbench/engine/lifecycle-chains.ts:182` names it, but `observe-alerts.ts`/`observe-views.ts` do not list active treatments with `withdrawalTicksRemaining` and blocked products. This is the residual of v2 small-ruminant N1.

**Agent impact.** Copper safety is committable and consequential, but an agent cannot pre-assess risk or see the withdrawal clock in observation. Source-verified, runtime not re-probed.
