# Stage 3 — Second opinion

**Verdict:** Partially functional. `resolveSecondOpinion` produces a bounded state-derived clearance, but it only reconciles one agronomist reply against a single extension bulletin draw, not two conflicting paid replies (F111-01).

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Second-opinion resolver | `src/farmbench/engine/consultation.ts#resolveSecondOpinion:938` | source-verified | pass (limited) |
| Agronomist/crop-only precondition | `consultation.ts:949-955` | source-verified | **F111-01** |
| Single bulletin source | `consultation.ts:957-972` (`adviceSource('extension_bulletin')` + one draw) | source-verified | **F111-01** |
| No caller-preferred answer | `consultation.ts:965-985` (seed + source accuracy) | source-verified | pass |

## Complete trace

- **Exposed:** `resolve_second_opinion` action registered in `manage_consultation` (`consultation.ts:274`).
- **Reachable:** only for an agronomist/crop consult with a suggestion and no prior second opinion.
- **Executed:** confidence from published source accuracy/bias plus a seeded draw; `cleared = confidence >= 0.6`.
- **Effective:** clears a conflict-verification spray hold; cost 0 (caps apply to bookings).
- **Observable/recoverable:** second opinion stored and shown in status; enabling tool named.
- **Settled/durable:** persists on the request.
- **Repeatable/economical:** one second opinion per consult; no free repeated resolution.
- **Finding link:** F111-01.

## Renewal (current source)

Renewed 2026-11-30: F111-01 open — single-source clearance, not two-reply reconciliation. Current symbols: `resolveSecondOpinion`, `CONSULTATION_TOOL_ALIASES`, `exportToolSchemas`, `contractReviewBlock`. Historical stage analysis above is retained.
