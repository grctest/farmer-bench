# Stage 07 — Failure modes and recovery

**Gate bottom line:** PASS

resistance is derived from persisted work orders, seeds each season and gates the next spray — the 'advisory-only' premise is stale.

## Trace

- **Exposed** — `scout_field`, spray booking (`field-work.ts:186`) and weeding work orders are single registrations.
- **Reachable** — Out-of-stage and non-row-crop tools are refused by `weedToolDecision` (`application-constraints.ts:733`).
- **Executed** — Over-large weeds for mechanical control and duplicate applications are handled in `crop-operations.ts:1289`; insufficient cash and blocked labels are checked in the spray booking path (`field-work-resistance.ts:100-214`, `application-constraints.ts:434-437,1369-1370`).
- **Effective** — Rejections are specific, non-destructive and name enabling tools (re-scout, get_crop_guide, spray gate).
- **Observable** — Violations and warnings are recorded on the field/notice surface.
- **Settled** — A rejected order posts no cash or inventory consumption.
- **Repeatable** — Both the field-work and spatial paths enforce the same decision; no dispatcher run was authorized.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Result |
|---|---|---|---|
| Legal/stage tool selection | `application-constraints.ts#weedToolDecision:733` | source-verified | PASS |
| Blocked label and resistance refusals | `application-constraints.ts:434-437; field-work-resistance.ts:203-214` | source-verified | PASS |

## Findings raised in this stage

- **WF-D-05 (Verdict-level)** — economic viability not verifiable. See [findings-and-fixes.md](findings-and-fixes.md).

No `runtime-probed` claim is made for this stage; dispatcher behavior was not re-probed.
