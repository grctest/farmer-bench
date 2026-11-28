# Stage 12 — Failure modes and recovery (flower cooler)

**Intent.** Force each guard: cash, duplicate build, over-capacity, failed cooler, warm hold, power/weather damage, out-of-window repair, cull sale and stale structure; each specific and non-destructive.

| Guard | Current source | Result |
|---|---|---|
| Insufficient cash / duplicate build | no cooler build path exists | Fail (F-C4) |
| Over-capacity / failed / warm cooler | no cooler capacity/failure/setpoint asset; `holdFlowers` guards only lot identity/quantity | Fail (F-C2/F-C5) |
| Power/weather damage | no cooler asset to damage | Fail (F-C5) |
| Out-of-window repair / stale structure | no cooler state | Fail (F-C1) |
| Rejected cull sale | sale price from grade; cull discount applies via `GRADE_DISCOUNTS` | Pass (lot-level) |

**Evidence matrix:** missing cooler guards [source-verified F-C2/F-C4/F-C5]; lot-level guards [source-verified Pass]; cull discount [source-verified Pass].

**Findings:** F-C2 (High), F-C4 (High), F-C5 (Medium). No mint path exists because no cooler mechanics exist; after implementation each guard must be non-destructive. **Regression:** + (post-fix) every guard named + enabling tool, no mint/half-cooling/stranded bunches; - healthy path unaffected.
