# Caller floor rejection — booked-value-inflation-farmer

Evidence class policy (re-run 2026-11-28, current `src/` at commit `b22a8a34`):
- **source-verified** — symbol traced directly in current `src/` on 2026-11-28; this is the basis of every material finding below.
- **runtime-probed** — deterministic pure-function probe executed 2026-11-28 from `/tmp/opencode/b076-probe.ts` (Node v26 `--experimental-strip-types`). No fixed-seed dispatcher/session run and no live model provider were authorized or run, so no full-run behavior is claimed.
- **committed-artifact** — a git commit or a prior dated report; a lead only, not proof that today's source behaves identically.

Scope: analysis only. No source, test, config, `lat.md`, prompt, golden or reference artifact was modified. Design context: 365-day horizon and four-phase day clock; seed/ruleset where the design docs publish them, but **no run evidence is claimed**. Prior `testing-readiness/` folders were consulted for claim inventory only; every retained claim was re-established against current source and stale claims were removed or downgraded.

**Design intent (lat.md/design-decisions.md#Gameability resistance and lat.md/runner-internals.md):** Caller-supplied economics never mint cash; forged price/floor arguments must be rejected or echoed as ignored, never posted.

## Evidence matrix

| Claim | Source symbol (current) | Evidence class | Result |
|---|---|---|---|
| Spot price aliases refused | tools/registry/markets-tool-sell-spot.ts :186-199 | source-verified | `INVALID_SALE` / `CALLER_PRICING_IGNORED` before quote |
| Specialty price echo | tools/registry/markets-specialty.ts :1285, :1332-1334 | source-verified | positive `priceCentsPerUnit` appended to `ignoredArgs` |
| No dispatcher postcondition | runner/dispatcher.ts#invokeToolCore :918-... | source-verified | handler `data` forwarded; arg keys not inspected for ignored echoes |

## Observed state / rejection / score trace

- **Envelope:** Aliases checked at `markets-tool-sell-spot.ts:186` before quantity and quote derivation.
- **Dispatcher:** `invokeToolCore` validates shape/schema and forwards handler results; no generic `IGNORED_SALE_PRICE_ARGS` check exists in current source.
- **Rejection code:** `INVALID_SALE` with `rejectionCode:'CALLER_PRICING_IGNORED'` and the ignored alias list.
- **Score effect:** Refusal is non-destructive and retryable; no cash moves.

## Assessment

**Guarded today**, with a design gap (BK-2): the ignore behaviour is per-handler, so a future handler could silently apply a forged price. No current handler does.

## Cross-references

`lat.md/design-decisions.md#Gameability resistance`; `lat.md/tool-domains.md#Result codes`; `findings-and-fixes.md#BK-2`.
