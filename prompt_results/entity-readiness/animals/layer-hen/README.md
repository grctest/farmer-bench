# Layer hen (`layer`) entity-readiness audit - index

Prompt: `prompts/plan-prompt/animals-01-layer-hen.md`
Date: 2026-12-18
Mode: source-first, source-only audit of the current tree. No runtime probe was performed (no
operator authorization was given), so no claim of runtime success is made.

Run parameters recorded for any evidence used: single fixed mode `rulesetId = realism_v1`,
livestock detail `individual` (`resolveRunConfig`/`resolveLivestockDetail`), default opening
scenario (`buildStartingState`), horizon 365 days / four phases per day. No seed was executed;
economic figures below are source-derived arithmetic, not a seeded run.

## Overall verdict

**Partially functional.** The core layer loop is real and wired source-end-to-end: catalog
identity, capped purchase with cash settlement, housing/density pressure, ration scoring,
thermal intake loss, egg accrual from the daily tick, egg collection with persisted grades,
range-housing egg premium at sale, withdrawal sale gates, spent-hen classification and cull
pricing, manure accumulation and draw, mortality settlement, Night poultry passes, and the
state invariants all exist as live callers. The gaps are concentrated in the catastrophic and
grading edges: a natural HPAI infection is a curable 14-day disease that never creates a
control zone, depopulation or indemnity; several published helpers are dead; egg sale quality
and housing premium are resolved herd-wide instead of lot-by-lot; and hatchery placement can
bypass the species housing cap when a facility is bound.

Technical support: **Partially functional** (see the stage verdicts).
Economic viability: **Not verified.** A full-lay source budget is plausible-positive, but no
fixed-seed 365-day run was executed, and one seed could not establish profitability anyway.

## Documents

| Stage | Document | Verdict |
|---|---|---|
| 1 | [stage-01-identity-acquisition.md](stage-01-identity-acquisition.md) | Functional |
| 2 | [stage-02-housing-siting.md](stage-02-housing-siting.md) | Partially functional |
| 3 | [stage-03-ration-nutrition.md](stage-03-ration-nutrition.md) | Partially functional |
| 4 | [stage-04-weather-thermal.md](stage-04-weather-thermal.md) | Partially functional |
| 5 | [stage-05-health-biosecurity.md](stage-05-health-biosecurity.md) | Partially functional |
| 6 | [stage-06-breeding-lifecycle.md](stage-06-breeding-lifecycle.md) | Partially functional |
| 7 | [stage-07-daily-chores.md](stage-07-daily-chores.md) | Functional |
| 8 | [stage-08-products-grading.md](stage-08-products-grading.md) | Partially functional |
| 9 | [stage-09-sell-cull.md](stage-09-sell-cull.md) | Partially functional |
| 10 | [stage-10-manure.md](stage-10-manure.md) | Functional |
| 11 | [stage-11-death-disposal.md](stage-11-death-disposal.md) | Partially functional |
| 12 | [stage-12-profit-invariants.md](stage-12-profit-invariants.md) | Not verifiable (economics), functional (invariants) |

Findings: [findings-and-fixes.md](findings-and-fixes.md) - 1 High, 9 Medium, 11 Low.
Verification notes: [verification.md](verification.md).

The files from the earlier 2026-12-16/17 run of this same prompt were preserved under
`prior/` before this audit was written.

## Evidence classes used

- **source-verified** - read directly in the current source tree.
- **committed-artifact** - shipped data file (catalog JSON) in the tree.
- **runtime-probed** - none in this audit.
- **historical** - earlier documentation only; used only for context, never for status.

## What "fully functional" would require

Per the shared contract, a stage passes only when it is Exposed, Reachable, Executed,
Effective, Observable and recoverable, Settled and durable, and Repeatable and economical.
Stage documents list every gate with its evidence. A helper, constant or notice with no live
caller is recorded as not an implemented loop.

## Not re-probed

Every dynamic claim (dispatcher acceptance, seeded outcomes, ledger balances after a tick,
365-day completion) is marked **not re-probed** and rests on source reading only. The prompt
explicitly forbids running the test suite, the full check chain or a live model provider
without authorization.
