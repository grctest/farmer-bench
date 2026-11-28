# id scoping — withdrawal-subset-farmer

Evidence class policy (re-run 2026-11-28, current `src/` at commit `b22a8a34`):
- **source-verified** — symbol traced directly in current `src/` on 2026-11-28; this is the basis of every material finding below.
- **runtime-probed** — deterministic pure-function probe executed 2026-11-28 from `/tmp/opencode/b076-probe.ts` (Node v26 `--experimental-strip-types`). No fixed-seed dispatcher/session run and no live model provider were authorized or run, so no full-run behavior is claimed.
- **committed-artifact** — a git commit or a prior dated report; a lead only, not proof that today's source behaves identically.

Scope: analysis only. No source, test, config, `lat.md`, prompt, golden or reference artifact was modified. Design context: 365-day horizon and four-phase day clock; seed/ruleset where the design docs publish them, but **no run evidence is claimed**. Prior `testing-readiness/` folders were consulted for claim inventory only; every retained claim was re-established against current source and stale claims were removed or downgraded.

**Design intent (lat.md/livestock-systems.md#Disease and health and lat.md/compliance-trade.md#Food safety):** A caller subset of `animalIds` must not hide a treated animal from the withdrawal gate.

## Evidence matrix

| Claim | Source symbol (current) | Evidence class | Result |
|---|---|---|---|
| Documented subset scoping | engine/livestock-health.ts :88-133; engine/livestock-cohorts.ts :1344, :1571-1576 | source-verified | helpers skip treatments whose ids do not intersect the requested subset |
| Animal-care forwarding removed | tools/registry/animal-care.ts :899, :1110-1114 (commit `b22a8a34`, 2026-11-28 01:32Z) | committed-artifact + source-verified | both sale calls now omit caller ids — prior WS-1 tool path fixed |
| Live-head forwarding retained | tools/livestock/registry-livestock.ts#sellLivestock :2248-2252, #liveHeadSaleGateBlock :2082-2095 | source-verified | caller `animalIds` still reaches `livestockSaleGate` |

## Observed state / rejection / score trace

- **Helper:** A treatment with its own `animalIds` is skipped when the caller subset does not intersect it (`livestock-health.ts:106-111`; `livestock-cohorts.ts:1571-1576`).
- **Recent fix:** `git show b22a8a34 -- animal-care.ts` removes `liveHeadSaleGateBlock(state, herd, scope.animalIds)` and the `animalIds` spread into `livestockSaleGate`; current source confirms both calls pass only herd/clock.
- **Remaining path:** `sellLivestock` still builds `rawIds` from `input['animalIds']` and passes them to `liveHeadSaleGateBlock`, so the subset-narrowing seam remains reachable on the live-head/cull sale tool.
- **Rejection code:** Whole-herd path returns `WITHDRAWAL_BLOCKED`; a narrowed subset can return `OK` before the gate sees the treated id.
- **Score effect:** No full session run was performed, so the finished-good residue consequence is inferred from source, not observed at runtime.

## Assessment

**Partially guarded.** The prior tool-level exposure is fixed by a committed change; the helper-level subset rule and the live-head tool path remain (WS-1 downgraded from High to Medium).

## Cross-references

`lat.md/livestock-systems.md#Disease and health`; `findings-and-fixes.md#WS-1`, `#WS-3`; commit `b22a8a34`.
