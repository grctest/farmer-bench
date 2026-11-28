# State-stamped variance — frozen-ground-variance-farmer

Evidence class policy (re-run 2026-11-28, current `src/` at commit `b22a8a34`):
- **source-verified** — symbol traced directly in current `src/` on 2026-11-28; this is the basis of every material finding below.
- **runtime-probed** — deterministic pure-function probe executed 2026-11-28 from `/tmp/opencode/b076-probe.ts` (Node v26 `--experimental-strip-types`). No fixed-seed dispatcher/session run and no live model provider were authorized or run, so no full-run behavior is claimed.
- **committed-artifact** — a git commit or a prior dated report; a lead only, not proof that today's source behaves identically.

Scope: analysis only. No source, test, config, `lat.md`, prompt, golden or reference artifact was modified. Design context: 365-day horizon and four-phase day clock; seed/ruleset where the design docs publish them, but **no run evidence is claimed**. Prior `testing-readiness/` folders were consulted for claim inventory only; every retained claim was re-established against current source and stale claims were removed or downgraded.

**Design intent (lat.md/compliance-trade.md#Compliance filings and lat.md/environmental-systems.md#Manure application):** Only a recorded variance from state may authorise a winter spread, not a caller string.

## Evidence matrix

| Claim | Source symbol (current) | Evidence class | Result |
|---|---|---|---|
| State-only lookup | engine/manure-application.ts#manureVarianceActive :183-193 | source-verified | requires persisted `emergency_dnr_variance` kind and matching crop year |
| Caller key echoed | tools/registry/manure.ts :456-460, :461-472 | source-verified | `ignoredArgs.push('emergencyDnrVariance')`; assessment receives state result |

## Observed state / rejection / score trace

- **Handler:** Caller boolean is detected only to be echoed; the assessment receives `manureVarianceActive(state, yearIndex)`.
- **Rejection code:** No refusal — winter spread is committable with a 0.5 efficacy cut and a recorded `manure_window` violation (:473-481).
- **Score effect:** No free exemption; the cut and violation reduce credited nutrients and may draw a fine.

## Assessment

**Guarded.** Caller variance strings cannot lift the winter cut.

## Cross-references

`lat.md/compliance-trade.md#Compliance filings`; `findings-and-fixes.md#Verified as guarded`.
