# Stage 5 — Wildfire events (smoke and bees)

**Intent.** Do smoke/wildfire events fire and connect to anything apiary-related?

**Source-verified chain.** `events.json:320-327` defines `wildfire_smoke` with `annual_probability=0.12`, duration 6 ticks and `affected_systems` including `apiary`. `events.ts#createEventSystem:290` rolls it on the event stream (`:333-345`) and, on trigger, raises the cached work-window smoke index to `WILDFIRE_SMOKE_INDEX=80` (`:273`, `:473-488`) when the work-window seam exists. `bees.ts:919-923` reads that cached index (or uses 80 directly if the seam is absent) and routes it into forage and taint (stages 3–4). `apiaryAlerts` warns on accumulated taint (`bees.ts:776-783`); `isEventActive(state.events,'wildfire_smoke',...)` is the direct fallback.

**Verdict:** wildfire smoke fires, publishes a signal, and reaches apiary forage/honey/health. No dead link.
