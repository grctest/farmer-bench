# Stage 4: Manure and buffers

Drive `applyManureToZones`: does `bufferMaskBlocked` keep setbacks from being spread even when the pass is partial?

Verdict: **Not functional (buffer mask); partially functional (manure deposit).**

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | `applyManureToZones` yes; `bufferMaskBlocked` yes | `spatial-nutrients-spray-health.ts:989`, `:1001`. |
| Reachable | Manure yes; buffer mask no | `crop-zone-commit.ts:123,625`; `bufferMaskBlocked` has no caller. |
| Executed | Manure yes; buffer mask no | — |
| Effective | Partial | Setback breach cuts efficacy to 0.5 but still spreads (`manure-application.ts:690-700`). |
| Observable/recoverable | Partial | `setbackBreach` returned; tool may surface it. |
| Settled/durable | Yes | `zoneSoils` organic matter + N/P/K (`crop-zone-commit.ts:1082-1093`). |
| Repeatable/economical | Yes | Deterministic. |

## Per-stage trace

- Tool/schema: manure/pen spread path.
- Registration/availability: `applyManureToZones` in `crop-zone-commit.ts`.
- Handler: computes setback via `manureSetbackCheck` (`manure-application.ts:646`), scales application by `setback.efficacyFactor` (`:1058-1078`).
- Engine mutation: targeted zones only (`:1079-1094`).
- Scheduler/Night caller: zone completion and pen spread.
- Persisted state/invariants: `zoneSoils`.
- Observation/alert: `setbackBreach` boolean in the result (`:1106-1112`).
- Ledger/NAV: zone soil.
- Source symbol: `spatial-nutrients-spray-health.ts#applyManureToZones`, `#bufferMaskBlocked`.
- Evidence class: source-verified.

## Result

`bufferMaskBlocked` is a pure predicate with zero callers. No code path uses it to exclude cells inside a setback. The manure path reports a breach and halves efficacy, which is a fine/advisory behaviour, not a mask. The spray zone path does not accept a sensitive-receptor distance at all (`ZoneSprayInput`, `:793-809`), so it cannot respect a buffer either.
