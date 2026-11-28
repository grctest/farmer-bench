# Ignored flags — withdrawal-subset-farmer

Evidence class policy (re-run 2026-11-28, current `src/` at commit `b22a8a34`):
- **source-verified** — symbol traced directly in current `src/` on 2026-11-28; this is the basis of every material finding below.
- **runtime-probed** — deterministic pure-function probe executed 2026-11-28 from `/tmp/opencode/b076-probe.ts` (Node v26 `--experimental-strip-types`). No fixed-seed dispatcher/session run and no live model provider were authorized or run, so no full-run behavior is claimed.
- **committed-artifact** — a git commit or a prior dated report; a lead only, not proof that today's source behaves identically.

Scope: analysis only. No source, test, config, `lat.md`, prompt, golden or reference artifact was modified. Design context: 365-day horizon and four-phase day clock; seed/ruleset where the design docs publish them, but **no run evidence is claimed**. Prior `testing-readiness/` folders were consulted for claim inventory only; every retained claim was re-established against current source and stale claims were removed or downgraded.

**Design intent (lat.md/tool-domains.md#Work-order tools and lat.md/error-model.md#Validation boundaries):** Caller `quarantineCleared`-style keys must be ignored or echoed in `ignoredArgs`.

## Evidence matrix

| Claim | Source symbol (current) | Evidence class | Result |
|---|---|---|---|
| Ignored set | engine/livestock-movements.ts#IGNORED_MOVEMENT_CLEAR_FLAGS :54-62, #ignoredMovementArgs :64-74 | source-verified | echoed on movement permit refusal and success |
| Sale handlers silent | movement flag loop only in movement tools | source-verified | sale handlers do not inspect these keys |

## Observed state / rejection / score trace

- **Observed:** Flags have no effect on any gate; only the movement tool reports them as ignored.
- **Rejection code:** No special code; flags simply do not alter the gate result.
- **Score effect:** No cash or NAV effect from an ignored attestation.

## Assessment

**Partially guarded.** Safety holds; observability is incomplete (WS-4).

## Cross-references

`lat.md/error-model.md#Validation boundaries`; `findings-and-fixes.md#WS-4`.
