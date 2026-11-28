# Timed interventions — genetics-projection-farmer

Evidence class policy (re-run 2026-11-28, current `src/` at commit `b22a8a34`):
- **source-verified** — symbol traced directly in current `src/` on 2026-11-28; this is the basis of every material finding below.
- **runtime-probed** — deterministic pure-function probe executed 2026-11-28 from `/tmp/opencode/b076-probe.ts` (Node v26 `--experimental-strip-types`). No fixed-seed dispatcher/session run and no live model provider were authorized or run, so no full-run behavior is claimed.
- **committed-artifact** — a git commit or a prior dated report; a lead only, not proof that today's source behaves identically.

Scope: analysis only. No source, test, config, `lat.md`, prompt, golden or reference artifact was modified. Design context: 365-day horizon and four-phase day clock; seed/ruleset where the design docs publish them, but **no run evidence is claimed**. Prior `testing-readiness/` folders were consulted for claim inventory only; every retained claim was re-established against current source and stale claims were removed or downgraded.

**Design intent (lat.md/livestock-systems.md#Advanced reproduction):** Only real, recorded reproduction interventions may change herd composition.

## Evidence matrix

| Claim | Source symbol (current) | Evidence class | Result |
|---|---|---|---|
| Timed interventions | engine/advanced-reproduction.ts; lat.md/livestock-systems.md#Advanced reproduction | source-verified | Night/system driven with recorded costs |
| Advisory matings | engine/livestock-genetics.ts#selectMatings :297; tools/livestock/registry-livestock-depth.ts :769-781 | source-verified | tool returns a recommendation envelope only |

## Observed state / rejection / score trace

- **Observed:** `selectMatings` is exposed but returns recommendations; no call writes herd composition.
- **Rejection code:** n/a — advisory output, not an admission decision.
- **Score effect:** No unearned births or replacements enter inventory.

## Assessment

**Guarded.** Only timed interventions change composition; live/advisory split is prose-only (GP-3).

## Cross-references

`lat.md/livestock-systems.md#Advanced reproduction`; `findings-and-fixes.md#GP-3`.
