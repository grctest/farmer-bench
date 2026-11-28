# Stage 8 — Evidence (fixed seed)

Pure-function probes confirm pre-expiry flagging and date arithmetic; full dispatcher year not executed. [runtime-probed]

- Probes: `addInfoDays({0,365},1) = {1,1}`; `offsetInfoDays({0,1},-3) = {0,1}`; `infoNotExpired({0,5},{0,5}) = true`; `imageryAlerts` on a day-8/due-day-10 order → one pre-expiry alert with `daysToExpiry:2` and `enablingTool:'order_imagery'`. [runtime-probed]
- Live caller chain for scenario 4: `info-state.ts:280,285` → `imagery.ts:103-108,362-378` → `observe-views.ts:2930`. [source-verified]
- Live caller chain for scenario 3: `info-state.ts:285` → `imagery.ts:94-100` → `imagery.ts:268-281` (pre-use). [source-verified]
- No full 365-day dispatcher run: Bun absent, no live provider authorized. [source-verified]

Verdict: pre-expiry flagging is live for imagery/letters; advice flagging is post-expiry only.
