# Setback check — frozen-ground-variance-farmer

Evidence class policy (re-run 2026-11-28, current `src/` at commit `b22a8a34`):
- **source-verified** — symbol traced directly in current `src/` on 2026-11-28; this is the basis of every material finding below.
- **runtime-probed** — deterministic pure-function probe executed 2026-11-28 from `/tmp/opencode/b076-probe.ts` (Node v26 `--experimental-strip-types`). No fixed-seed dispatcher/session run and no live model provider were authorized or run, so no full-run behavior is claimed.
- **committed-artifact** — a git commit or a prior dated report; a lead only, not proof that today's source behaves identically.

Scope: analysis only. No source, test, config, `lat.md`, prompt, golden or reference artifact was modified. Design context: 365-day horizon and four-phase day clock; seed/ruleset where the design docs publish them, but **no run evidence is claimed**. Prior `testing-readiness/` folders were consulted for claim inventory only; every retained claim was re-established against current source and stale claims were removed or downgraded.

**Design intent (lat.md/environmental-systems.md#Manure application):** `manureSetbackCheck` must reduce or block application near a protected boundary.

## Evidence matrix

| Claim | Source symbol (current) | Evidence class | Result |
|---|---|---|---|
| Persisted distances | engine/manure-application.ts#manureSetbackCheck :630; tools/registry/manure.ts :530-568 | source-verified | caller setback keys echoed; unknown distances warn and cut efficacy |
| Breach effect | tools/registry/manure.ts :566-568 | source-verified | `efficacyFactor *= setback.efficacyFactor`, violation recorded |

## Observed state / rejection / score trace

- **Observed:** Setback is 'free will with fines': the spread posts but efficacy drops and the breach is recorded.
- **Rejection code:** No hard block by design; warnings include `setback_unknown:state_distances_required`.
- **Score effect:** Credited N/P/K reflect the reduced efficacy, so no free nutrient from a setback breach.

## Assessment

**Guarded.** The setback gate bites at settlement as designed.

## Cross-references

`lat.md/environmental-systems.md#Manure application`; `findings-and-fixes.md#Verified as guarded`.
