# Stage 3 — Smoke gating

**Question:** does a seeded smoke restriction actually block spray and outdoor work when the index is high?

## Source-verified caller chain

`work order creation` → `src/farmbench/tools/registry-work-orders.ts:416-436`: when `operation` is `spray` or `harvest`, it calls `workWindowGate(state, operation, field.trafficable || trafficOverride)` and returns the gate's `code`, `day`, `restartDelayHours` and `enablingTool` when `code !== 'OK'`.

- `workWindowGate` (`src/farmbench/engine/work-windows.ts:183-201`) calls `assessWorkWindow`; smoke `>= 55` yields code `SMOKE_RESTRICTED` for spray/harvest/outdoor when no lightning is active (`work-windows.ts:136-147,148-174`).
- Raw smoke values are also raised by the wildfire-smoke catalog event: `events.ts:480-485` lifts the cached `smokeIndex` to `WILDFIRE_SMOKE_INDEX = 80` (`events.ts:273`), so an event-driven smoke day closes the window too.
- `workWindowAlerts` publishes `Air quality index N restricts outdoor work` at high severity (`work-windows.ts:237-245`), and notice promotion makes the enabling tool visible to the agent (`observe-views.ts:2893`).
- `carry-over.ts:535-553` holds a paused order on `SMOKE_RESTRICTED`, so an already-queued spray is not resumed into smoke.

## Gaps / broken

- `outdoor` is not a work-order *operation* in the spray/harvest gate: `registry-work-orders.ts:416` maps only `spray`/`harvest`. Outdoor crew work is gated only at the **resume** path (`scheduler.ts:1419`, `carry-over.ts:535-553`), not at work-order creation — a new outdoor order can be created while smoke is high.
- `trafficOverride` (`registry-work-orders.ts:423`) is a caller-supplied boolean OR'd with `field.trafficable`; it cannot lift smoke/lightning, only trafficability, so the smoke gate itself is not bypassable.

**Verdict:** works for spray and harvest work orders and for paused-order resume; outdoor creation is not gated. **Runtime-probed: none.**
