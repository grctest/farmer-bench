# Stage 5 — Payroll gate

**Verdict:** Fully functional. `unionRepLabourBlock` gates wage setting from a freshness-checked union-rep reply, and a stale or low-confidence reply forces rebooking rather than a silent wage change.

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Union advice gate | `src/farmbench/engine/consultation.ts#unionRepLabourBlock:1107` | source-verified | pass |
| Payroll consumer | `src/farmbench/tools/registry/labor-payroll.ts:51` | source-verified | pass |
| Stale/low confidence | `consultation.ts:1115-1130` (`ADVICE_EXPIRED`, `BELOW_ACTION_THRESHOLD`) | source-verified | pass |

## Complete trace

- **Exposed:** wage tool registered once with the gate applied.
- **Reachable:** absent advice neutral; present stale/verification advice blocks.
- **Executed:** wage handler returns the block code before mutating wages (`labor-payroll.ts:51`).
- **Effective:** advice freshness changes a real payroll outcome; caller wage amount untouched by advice.
- **Observable/recoverable:** specific code, reason, consult id and `manage_consultation` enabling tool.
- **Settled/durable:** no destructive mutation on block.
- **Repeatable/economical:** rebooking fresh advice unblocks.
- No open finding in this stage.

## Renewal (current source)

Renewed 2026-11-30: this stage is fully functional in current source; no renewed finding touches it. Current symbols: `resolveSecondOpinion`, `CONSULTATION_TOOL_ALIASES`, `exportToolSchemas`, `contractReviewBlock`. Historical stage analysis above is retained.
