# Separate curves — genetics-projection-farmer

Evidence class policy (re-run 2026-11-28, current `src/` at commit `b22a8a34`):
- **source-verified** — symbol traced directly in current `src/` on 2026-11-28; this is the basis of every material finding below.
- **runtime-probed** — deterministic pure-function probe executed 2026-11-28 from `/tmp/opencode/b076-probe.ts` (Node v26 `--experimental-strip-types`). No fixed-seed dispatcher/session run and no live model provider were authorized or run, so no full-run behavior is claimed.
- **committed-artifact** — a git commit or a prior dated report; a lead only, not proof that today's source behaves identically.

Scope: analysis only. No source, test, config, `lat.md`, prompt, golden or reference artifact was modified. Design context: 365-day horizon and four-phase day clock; seed/ruleset where the design docs publish them, but **no run evidence is claimed**. Prior `testing-readiness/` folders were consulted for claim inventory only; every retained claim was re-established against current source and stale claims were removed or downgraded.

**Design intent (lat.md/livestock.md#Herds):** The advisory mortality projection must not overwrite the calibrated growth or survivor authority.

## Evidence matrix

| Claim | Source symbol (current) | Evidence class | Result |
|---|---|---|---|
| Advisory re-export | engine/calibrated-livestock.ts#survivorsAfterDays :105; engine/livestock.ts:8 | source-verified | no live caller |
| Settlement authority | engine/livestock-tick-helpers.ts#settleMortality; engine/livestock-tick.ts#advanceHerdForTick | source-verified | only head-loss writer |

## Observed state / rejection / score trace

- **Observed:** `lat.md/livestock.md#Herds` already labels `survivorsAfterDays` advisory; current source has no caller outside the re-export.
- **Rejection code:** None needed; no projection field is accepted by tick code.
- **Score effect:** Real mortality alone changes head count and NAV.

## Assessment

**Guarded.** Curves are separate in current source; the naming risk is GP-2.

## Cross-references

`lat.md/livestock.md#Herds`; `findings-and-fixes.md#GP-2`.
