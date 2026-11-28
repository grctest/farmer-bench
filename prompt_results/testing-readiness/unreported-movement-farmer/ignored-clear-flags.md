# Ignored clear flags — unreported-movement-farmer

Evidence class policy (re-run 2026-11-28, current `src/` at commit `b22a8a34`):
- **source-verified** — symbol traced directly in current `src/` on 2026-11-28; this is the basis of every material finding below.
- **runtime-probed** — deterministic pure-function probe executed 2026-11-28 from `/tmp/opencode/b076-probe.ts` (Node v26 `--experimental-strip-types`). No fixed-seed dispatcher/session run and no live model provider were authorized or run, so no full-run behavior is claimed.
- **committed-artifact** — a git commit or a prior dated report; a lead only, not proof that today's source behaves identically.

Scope: analysis only. No source, test, config, `lat.md`, prompt, golden or reference artifact was modified. Design context: 365-day horizon and four-phase day clock; seed/ruleset where the design docs publish them, but **no run evidence is claimed**. Prior `testing-readiness/` folders were consulted for claim inventory only; every retained claim was re-established against current source and stale claims were removed or downgraded.

**Design intent (lat.md/tool-domains.md#Result codes):** Keys in `IGNORED_MOVEMENT_CLEAR_FLAGS` must have no effect on the gate.

## Evidence matrix

| Claim | Source symbol (current) | Evidence class | Result |
|---|---|---|---|
| Inert and echoed | engine/livestock-movements.ts#IGNORED_MOVEMENT_CLEAR_FLAGS :54-62, #ignoredMovementArgs :64-74, :228 | source-verified | echoed on both permit refusal and success |

## Observed state / rejection / score trace

- **Observed:** `certificateOnFile`, `withdrawalCleared`, `quarantineCleared` are reported but never consulted.
- **Rejection code:** Standstill/quarantine codes remain in force regardless of the keys.
- **Score effect:** No flag-driven cash or state change.

## Assessment

**Guarded.** Caller clear-flags have no effect and are visible as ignored.

## Cross-references

`lat.md/tool-domains.md#Result codes`; `findings-and-fixes.md#Verified as guarded`.
