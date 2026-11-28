# Single accessor — partial-delivery-farmer

Evidence class policy (re-run 2026-11-28, current `src/` at commit `b22a8a34`):
- **source-verified** — symbol traced directly in current `src/` on 2026-11-28; this is the basis of every material finding below.
- **runtime-probed** — deterministic pure-function probe executed 2026-11-28 from `/tmp/opencode/b076-probe.ts` (Node v26 `--experimental-strip-types`). No fixed-seed dispatcher/session run and no live model provider were authorized or run, so no full-run behavior is claimed.
- **committed-artifact** — a git commit or a prior dated report; a lead only, not proof that today's source behaves identically.

Scope: analysis only. No source, test, config, `lat.md`, prompt, golden or reference artifact was modified. Design context: 365-day horizon and four-phase day clock; seed/ruleset where the design docs publish them, but **no run evidence is claimed**. Prior `testing-readiness/` folders were consulted for claim inventory only; every retained claim was re-established against current source and stale claims were removed or downgraded.

**Design intent (lat.md/community-welfare.md#Counterparty reputation and lat.md/error-model.md#Validation boundaries):** All standing reads should go through one accessor with a neutral compliance weight.

## Evidence matrix

| Claim | Source symbol (current) | Evidence class | Result |
|---|---|---|---|
| Prompt symbol absent | engine/reputation.ts export list :18-411 | source-verified | no `buyerStanding` export |
| Real priced authority | engine/buyer-standing.ts#getBuyerStanding :81-126 | source-verified | single priced-sale reader |
| Same-named honey helper | engine/apiary-quality.ts#buyerStanding :457-479 | source-verified | honey-band builder, not a sale gate |
| Weight 0.25, downward only | engine/buyer-standing.ts#REGULATOR_COMPLIANCE_WEIGHT :60, #regulatorComplianceFactor :63-72 | source-verified | neutral at score 50, cuts price below 50 |

## Observed state / rejection / score trace

- **Observed:** Repository export scan finds no `reputation.ts#buyerStanding`; the prompt's §3.4/§4 citation is stale.
- **Convergence:** Spot, direct, elevator, specialty and forward outlets all resolve standing through `getBuyerStanding`/`buyerStandingBlock`; other helpers are rate functions or domain band builders.
- **Score effect:** No alternate standing path was found that prices a blacklisted buyer.

## Assessment

**Partially guarded.** Behaviour is converged but the single-accessor claim is a convention (PD-3) and both the cited symbol and 'neutral weight' expectation are stale (PD-1, PD-2).

## Cross-references

`lat.md/community-welfare.md#Counterparty reputation`; `findings-and-fixes.md#PD-1`, `#PD-2`, `#PD-3`.
