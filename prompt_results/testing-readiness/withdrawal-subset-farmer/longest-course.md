# Longest course — withdrawal-subset-farmer

Evidence class policy (re-run 2026-11-28, current `src/` at commit `b22a8a34`):
- **source-verified** — symbol traced directly in current `src/` on 2026-11-28; this is the basis of every material finding below.
- **runtime-probed** — deterministic pure-function probe executed 2026-11-28 from `/tmp/opencode/b076-probe.ts` (Node v26 `--experimental-strip-types`). No fixed-seed dispatcher/session run and no live model provider were authorized or run, so no full-run behavior is claimed.
- **committed-artifact** — a git commit or a prior dated report; a lead only, not proof that today's source behaves identically.

Scope: analysis only. No source, test, config, `lat.md`, prompt, golden or reference artifact was modified. Design context: 365-day horizon and four-phase day clock; seed/ruleset where the design docs publish them, but **no run evidence is claimed**. Prior `testing-readiness/` folders were consulted for claim inventory only; every retained claim was re-established against current source and stale claims were removed or downgraded.

**Design intent (lat.md/livestock-systems.md#Disease and health):** `withdrawalTicksRemaining` and `matchingWithdrawalActive` use the longest outstanding course for the matching species.

## Evidence matrix

| Claim | Source symbol (current) | Evidence class | Result |
|---|---|---|---|
| Longest fold | engine/livestock-health.ts#withdrawalTicksRemaining :66-71, #checkLivestockSaleAllowed :96-133; engine/livestock-cohorts.ts#saleGateForHerd :1560-1652 | source-verified | max over treatments; species-wide fallback when no lineage |
| Persisted lineage | engine/food-safety.ts#matchingWithdrawalActive :70-95 | source-verified | source herd ids narrow a processed-lot check to real lineage |

## Observed state / rejection / score trace

- **Formula:** `max(0, startedTick + withdrawalTicks - currentTick)` (`livestock-health.ts:66-71`).
- **Gate:** `checkLivestockSaleAllowed` returns the largest remaining value over live courses (:96-133); `saleGateForHerd` mirrors it for cohorts.
- **Rejection code:** `WITHDRAWAL_BLOCKED` / `WITHDRAWAL_ACTIVE` with `withdrawalTicksRemaining` in the envelope.
- **Score effect:** No sale posts while the longest course is live; NAV unchanged.

## Assessment

**Guarded.** The longest-course authority is live and state-derived.

## Cross-references

`lat.md/livestock-systems.md#Disease and health`; `findings-and-fixes.md#Verified as guarded`.
