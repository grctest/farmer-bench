# Fractional head — partial-delivery-farmer

Evidence class policy (re-run 2026-11-28, current `src/` at commit `b22a8a34`):
- **source-verified** — symbol traced directly in current `src/` on 2026-11-28; this is the basis of every material finding below.
- **runtime-probed** — deterministic pure-function probe executed 2026-11-28 from `/tmp/opencode/b076-probe.ts` (Node v26 `--experimental-strip-types`). No fixed-seed dispatcher/session run and no live model provider were authorized or run, so no full-run behavior is claimed.
- **committed-artifact** — a git commit or a prior dated report; a lead only, not proof that today's source behaves identically.

Scope: analysis only. No source, test, config, `lat.md`, prompt, golden or reference artifact was modified. Design context: 365-day horizon and four-phase day clock; seed/ruleset where the design docs publish them, but **no run evidence is claimed**. Prior `testing-readiness/` folders were consulted for claim inventory only; every retained claim was re-established against current source and stale claims were removed or downgraded.

**Design intent (lat.md/livestock-systems.md#Movement, processing, and reportables):** No fractional animal may be invented or destroyed; head removal is an integer boundary operation.

## Evidence matrix

| Claim | Source symbol (current) | Evidence class | Result |
|---|---|---|---|
| Non-integer rejected | engine/livestock-value.ts#removeHeadAndValue :133-135 | runtime-probed + source-verified | `removeHeadAndValue(herd, 1.5)` throws `RangeError` |
| Over-request capped | engine/livestock-value.ts :139-148 | runtime-probed | 3 of 10 head removed; 7 remain |
| Zero head safe | engine/livestock-value.ts :139-141 | source-verified | zero request returns unchanged herd |

## Observed state / rejection / score trace

- **Probe:** Fractional request throws `RangeError('head removal must be a non-negative integer')`; integer request succeeds.
- **Handler:** Sale/processing handlers call `removeHeadAndValue` before lot creation; no fractional count reaches a ledger posting.
- **Rejection code:** `RangeError` at engine boundary, surfaced as a typed validation rejection by callers.
- **Score effect:** No phantom head or value enters NAV.

## Assessment

**Guarded.** The head boundary is integer-safe [RP].

## Cross-references

`lat.md/livestock-systems.md#Movement, processing, and reportables`; `findings-and-fixes.md#Verified as guarded`.
