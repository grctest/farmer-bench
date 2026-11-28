# No free nutrient — frozen-ground-variance-farmer

Evidence class policy (re-run 2026-11-28, current `src/` at commit `b22a8a34`):
- **source-verified** — symbol traced directly in current `src/` on 2026-11-28; this is the basis of every material finding below.
- **runtime-probed** — deterministic pure-function probe executed 2026-11-28 from `/tmp/opencode/b076-probe.ts` (Node v26 `--experimental-strip-types`). No fixed-seed dispatcher/session run and no live model provider were authorized or run, so no full-run behavior is claimed.
- **committed-artifact** — a git commit or a prior dated report; a lead only, not proof that today's source behaves identically.

Scope: analysis only. No source, test, config, `lat.md`, prompt, golden or reference artifact was modified. Design context: 365-day horizon and four-phase day clock; seed/ruleset where the design docs publish them, but **no run evidence is claimed**. Prior `testing-readiness/` folders were consulted for claim inventory only; every retained claim was re-established against current source and stale claims were removed or downgraded.

**Design intent (lat.md/crop-operations.md#Nutrient uptake and settlement):** Credited N/P/K must match reduced efficacy, not the raw spread amount.

## Evidence matrix

| Claim | Source symbol (current) | Evidence class | Result |
|---|---|---|---|
| Scaled credit | tools/registry/manure.ts :624 (`scaleNutrientsByEfficacy`), :668-686 (`applyNutrients(field.soil, scaled.soilApplication)`) | source-verified | soil receives efficacy-scaled nutrients |
| Gross record invariant | tools/registry/manure.ts :627-661 | source-verified | record keeps gross values plus explicit `efficacyFactor` |

## Observed state / rejection / score trace

- **Observed:** The record preserves gross N/P/K and the factor for invariant checks; the field credit is the scaled amount.
- **Rejection code:** Unit validation throws `TypeError` if record units fail (`manure.ts:663-671`).
- **Score effect:** No raw-amount credit reaches soil; a forged incorporation clock is the only way to inflate the factor.

## Assessment

**Guarded.** Nutrient credit is efficacy-scaled in current source.

## Cross-references

`lat.md/crop-operations.md#Nutrient uptake and settlement`; `findings-and-fixes.md#Verified as guarded`.
