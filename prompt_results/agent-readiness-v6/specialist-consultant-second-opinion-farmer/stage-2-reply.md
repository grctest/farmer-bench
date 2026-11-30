# Stage 2 — Reply

**Verdict:** Fully functional. A bounded, confidence-scored suggestion arrives on the due day from persisted state and never reveals hidden farm state.

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Reply resolution | `src/farmbench/engine/consultation.ts` (reply stream on arrival day) | source-verified | pass |
| Bounded confidence | `consultation.ts:421-423` (`briefQuality`, accuracy cap); `resolveSecondOpinion:965-972` | source-verified | pass |
| No hidden truth | `consultation.ts#consultEnablingTool:1001` (suggestion → real gated tool) | source-verified | pass |
| Freshness/expiry | `consultation.ts#consultationIsFresh`, `#STALE_ADVICE_DAYS` | source-verified | pass |

## Complete trace

- **Exposed:** status read discloses pending/resolved replies and confidence bands.
- **Reachable:** requires an arrived request; stale replies fail closed downstream.
- **Executed:** suggestion/confidence stored on the request; enabling tool names a real gated action.
- **Effective:** advice is advisory-only; no hidden state leaked.
- **Observable/recoverable:** alerts and status disclose arrival day, confidence and rebooking tool.
- **Settled/durable:** reply state persists across ticks/year boundary.
- **Repeatable/economical:** a second consult needs a fresh booking.
- No open finding in this stage.

## Renewal (current source)

Renewed 2026-11-30: this stage is fully functional in current source; no renewed finding touches it. Current symbols: `resolveSecondOpinion`, `CONSULTATION_TOOL_ALIASES`, `exportToolSchemas`, `contractReviewBlock`. Historical stage analysis above is retained.
