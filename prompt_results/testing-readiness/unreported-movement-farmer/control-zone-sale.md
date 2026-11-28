# Control-zone sale — unreported-movement-farmer

Evidence class policy (re-run 2026-11-28, current `src/` at commit `b22a8a34`):
- **source-verified** — symbol traced directly in current `src/` on 2026-11-28; this is the basis of every material finding below.
- **runtime-probed** — deterministic pure-function probe executed 2026-11-28 from `/tmp/opencode/b076-probe.ts` (Node v26 `--experimental-strip-types`). No fixed-seed dispatcher/session run and no live model provider were authorized or run, so no full-run behavior is claimed.
- **committed-artifact** — a git commit or a prior dated report; a lead only, not proof that today's source behaves identically.

Scope: analysis only. No source, test, config, `lat.md`, prompt, golden or reference artifact was modified. Design context: 365-day horizon and four-phase day clock; seed/ruleset where the design docs publish them, but **no run evidence is claimed**. Prior `testing-readiness/` folders were consulted for claim inventory only; every retained claim was re-established against current source and stale claims were removed or downgraded.

**Design intent (lat.md/compliance-trade.md#Food safety):** No bird from a control zone may be sold after the attempted move.

## Evidence matrix

| Claim | Source symbol (current) | Evidence class | Result |
|---|---|---|---|
| Helpers exist | engine/livestock-reportable.ts#insideStandstillRadius :114-125, #insideControlZone :139-150 | source-verified | correct zone math present |
| No live caller | engine/livestock-sale-gate.ts :175, :330-355 | source-verified | both checks gated on an optional field never supplied by six live sale callers |

## Observed state / rejection / score trace

- **Observed:** `orderStandstill` persists `controlZoneMiles`; a clear neighbouring flock reaches sale with no `CONTROL_ZONE_BLOCK`.
- **Rejection codes:** `CONTROL_ZONE_BLOCK` exists in the taxonomy (`livestock-sale-gate.ts:49,88`) but is unreachable.
- **Score effect:** A sale that should be blocked can post cash; no runtime session was authorized to quantify it.

## Assessment

**Unguarded on this path / High.** Same defect as WS-2.

## Cross-references

`lat.md/compliance-trade.md#Food safety`; `findings-and-fixes.md#UM-1`.
