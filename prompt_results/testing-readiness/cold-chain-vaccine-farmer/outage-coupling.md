# Outage coupling — cold-chain-vaccine-farmer

Evidence class policy (re-run 2026-11-28, current `src/` at commit `b22a8a34`):
- **source-verified** — symbol traced directly in current `src/` on 2026-11-28; this is the basis of every material finding below.
- **runtime-probed** — deterministic pure-function probe executed 2026-11-28 from `/tmp/opencode/b076-probe.ts` (Node v26 `--experimental-strip-types`). No fixed-seed dispatcher/session run and no live model provider were authorized or run, so no full-run behavior is claimed.
- **committed-artifact** — a git commit or a prior dated report; a lead only, not proof that today's source behaves identically.

Scope: analysis only. No source, test, config, `lat.md`, prompt, golden or reference artifact was modified. Design context: 365-day horizon and four-phase day clock; seed/ruleset where the design docs publish them, but **no run evidence is claimed**. Prior `testing-readiness/` folders were consulted for claim inventory only; every retained claim was re-established against current source and stale claims were removed or downgraded.

**Design intent (lat.md/enterprise-economics.md#Upkeep, insurance, and lending and lat.md/environmental-systems.md#Worker safety):** Generator power state must reach the fridge calculation through `advanceHerdWorkNight`.

## Evidence matrix

| Claim | Source symbol (current) | Evidence class | Result |
|---|---|---|---|
| Night caller | engine/herd-work.ts#advanceHerdWorkNight :438-..., :480; engine/herd-work.ts#VACCINE_FRIDGE_EXCURSION_C :43 | source-verified | outage warms fridge 4 °C/night toward 20 °C; excursion at 9 °C |
| Live Night wiring | engine/labor-system.ts :700 (Night caller) | source-verified | advanceHerdWorkNight is invoked in the Night pipeline |

## Observed state / rejection / score trace

- **Observed:** A powered farm with no herd-work seam is untouched; an outage-driven fridge warms and increments the excursion counter.
- **Rejection code:** n/a — Night simulation, not a tool call.
- **Score effect:** Repeated outages degrade vaccine potency before any vaccination tool is called.

## Assessment

**Guarded.** Power-to-fridge coupling is live in current source.

## Cross-references

`lat.md/enterprise-economics.md#Upkeep, insurance, and lending`; `lat.md/environmental-systems.md#Worker safety`.
