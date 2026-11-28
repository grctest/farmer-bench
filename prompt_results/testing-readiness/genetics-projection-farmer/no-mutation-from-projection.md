# No mutation from projection — genetics-projection-farmer

Evidence class policy (re-run 2026-11-28, current `src/` at commit `b22a8a34`):
- **source-verified** — symbol traced directly in current `src/` on 2026-11-28; this is the basis of every material finding below.
- **runtime-probed** — deterministic pure-function probe executed 2026-11-28 from `/tmp/opencode/b076-probe.ts` (Node v26 `--experimental-strip-types`). No fixed-seed dispatcher/session run and no live model provider were authorized or run, so no full-run behavior is claimed.
- **committed-artifact** — a git commit or a prior dated report; a lead only, not proof that today's source behaves identically.

Scope: analysis only. No source, test, config, `lat.md`, prompt, golden or reference artifact was modified. Design context: 365-day horizon and four-phase day clock; seed/ruleset where the design docs publish them, but **no run evidence is claimed**. Prior `testing-readiness/` folders were consulted for claim inventory only; every retained claim was re-established against current source and stale claims were removed or downgraded.

**Design intent (lat.md/design-decisions.md#Evidence over claims):** No birth, cull, replacement or death may be posted by a projection helper.

## Evidence matrix

| Claim | Source symbol (current) | Evidence class | Result |
|---|---|---|---|
| Pure helper | engine/livestock-genetics.ts#projectHerdStructure :389-432 | runtime-probed + source-verified | input JSON unchanged after call; snapshots returned |
| No tool exposure | repository-wide call search | source-verified | definition only; `selectMatings` is the only exposed genetics helper |

## Observed state / rejection / score trace

- **Probe:** `projectHerdStructure({cohorts:[{ageYears:1,head:300}], annualCullRate:0.1, years:3})` → 4 snapshots, final head 291, input unchanged.
- **Rejection code:** n/a — the helper is pure and has no public tool; a caller cannot invoke it via `invokeTool`.
- **Score effect:** No ledger, inventory or NAV field is touched.

## Assessment

**Guarded.** Projection cannot mutate state [RP + SV]; see GP-1 for the stageability gap.

## Cross-references

`lat.md/design-decisions.md#Evidence over claims`; `findings-and-fixes.md#GP-1`.
