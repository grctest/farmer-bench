# Reportable standstill — withdrawal-subset-farmer

Evidence class policy (re-run 2026-11-28, current `src/` at commit `b22a8a34`):
- **source-verified** — symbol traced directly in current `src/` on 2026-11-28; this is the basis of every material finding below.
- **runtime-probed** — deterministic pure-function probe executed 2026-11-28 from `/tmp/opencode/b076-probe.ts` (Node v26 `--experimental-strip-types`). No fixed-seed dispatcher/session run and no live model provider were authorized or run, so no full-run behavior is claimed.
- **committed-artifact** — a git commit or a prior dated report; a lead only, not proof that today's source behaves identically.

Scope: analysis only. No source, test, config, `lat.md`, prompt, golden or reference artifact was modified. Design context: 365-day horizon and four-phase day clock; seed/ruleset where the design docs publish them, but **no run evidence is claimed**. Prior `testing-readiness/` folders were consulted for claim inventory only; every retained claim was re-established against current source and stale claims were removed or downgraded.

**Design intent (lat.md/livestock-systems.md#Movement, processing, and reportables):** A reportable standstill and control zone must survive the `unreported` escape and block subsequent sales.

## Evidence matrix

| Claim | Source symbol (current) | Evidence class | Result |
|---|---|---|---|
| State-owned duration | engine/livestock-reportable.ts#REPORTABLE_STANDSTILL_DAYS :48, #standstillDaysFor :78-81, #orderStandstill :223-266 | source-verified | caller `standstillDays` overridden for reportable pathogens |
| Control-zone helpers | engine/livestock-reportable.ts#insideStandstillRadius :114-125, #insideControlZone :139-150 | source-verified | present and correct |
| Sale-side call missing | engine/livestock-sale-gate.ts :175, :330-355; no caller passes the field | source-verified | control-zone blocks never fire in live sale tools |

## Observed state / rejection / score trace

- **Observed:** `orderStandstill` persists `controlZoneMiles` on the infected herd, but a clear neighbouring flock reaches sale with no distance supplied.
- **Rejection codes:** `CONTROL_ZONE_BLOCK` / standstill constant exist in `livestock-sale-gate.ts:49,88` but are unreachable from the six live `livestockSaleGate` callers.
- **Score effect:** A control-zone sale can post cash that should have been blocked; no runtime session was authorized to quantify it.

## Assessment

**Partially guarded / High.** Standstill ordering holds but the sale-side control-zone check is dead (WS-2; same defect as UM-1).

## Cross-references

`lat.md/livestock-systems.md#Movement, processing, and reportables`; `findings-and-fixes.md#WS-2`.
