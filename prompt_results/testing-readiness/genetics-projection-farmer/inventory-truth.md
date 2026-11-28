# Inventory truth — genetics-projection-farmer

Evidence class policy (re-run 2026-11-28, current `src/` at commit `b22a8a34`):
- **source-verified** — symbol traced directly in current `src/` on 2026-11-28; this is the basis of every material finding below.
- **runtime-probed** — deterministic pure-function probe executed 2026-11-28 from `/tmp/opencode/b076-probe.ts` (Node v26 `--experimental-strip-types`). No fixed-seed dispatcher/session run and no live model provider were authorized or run, so no full-run behavior is claimed.
- **committed-artifact** — a git commit or a prior dated report; a lead only, not proof that today's source behaves identically.

Scope: analysis only. No source, test, config, `lat.md`, prompt, golden or reference artifact was modified. Design context: 365-day horizon and four-phase day clock; seed/ruleset where the design docs publish them, but **no run evidence is claimed**. Prior `testing-readiness/` folders were consulted for claim inventory only; every retained claim was re-established against current source and stale claims were removed or downgraded.

**Design intent (lat.md/scoring.md#NAV and outcomes):** Head count and receivable buckets must match persisted herd records after a tick.

## Evidence matrix

| Claim | Source symbol (current) | Evidence class | Result |
|---|---|---|---|
| Tick authority | engine/tick.ts#runTick; engine/livestock-tick.ts#advanceHerdForTick | source-verified | canonical head-count writers only |
| Invariants | engine/state/invariants.ts#assertStateInvariants :106 | source-verified | runs at tick boundaries; projected counts cannot enter state |

## Observed state / rejection / score trace

- **Observed:** No code path copies a projection snapshot into herd records or receivables.
- **Rejection code:** n/a
- **Score effect:** NAV changes only from real, recorded herd events.

## Assessment

**Guarded.** Inventory remains state-derived.

## Cross-references

`lat.md/scoring.md#NAV and outcomes`; `findings-and-fixes.md#Verified as guarded`.
