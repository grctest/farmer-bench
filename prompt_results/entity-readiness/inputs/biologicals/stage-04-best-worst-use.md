# Stage — Best and worst use (mycorrhizal_inoculant / seed_treatment (2,600¢ / 1,500¢ per acre))

Good vs bad use diverge only through **stacking** (over-application penalty) and **expiry** (effect stops after the authored window, with alerts). There is no crop/timing/window efficacy gate (finding window).

## Evidence matrix

| Aspect | Source symbol (current) | Evidence class | Verdict |
|---|---|---|---|
| Over-application | MAX_ACTIVE_AMENDMENTS_PER_ID=2, AMENDMENT_OVER_APPLICATION_PENALTY_CENTS_PER_ACRE=900 (:136-139) | source-verified | present |
| Expiry | isActiveAmendment (:121), AMENDMENT_EXPIRY_ALERT_DAYS=30 (:243) | source-verified | present |
| Window/timing efficacy | no growth-stage check in applySoilAmendment (:148-188) | source-verified | absent |

## End-to-end trace

- **Public tool/action:** `apply_soil_amendment`; `get_amendment_status` (registry/soil-amendments.ts:49).
- **Registration/availability:** `TOOL_REGISTRY` (src/farmbench/tools/registry.ts:578) is the single ordered registry; `providerVisibleTools` (:736) and `exportToolSchemas` (:802) expose the provider surface; `availableToolsForState` (:714) applies the state/phase predicate and `findTool` (:674) resolves names. The dispatcher (`invokeTool`, src/farmbench/runner/dispatcher.ts:835; `availableToolsForState` call at :496) validates (`validateToolArgs`) and normalizes (`normalizeToolArgKeys`) arguments before dispatch.
- **Handler:** Stacking penalty keyed on active same-id count (:170-185).
- **Engine mutation:** Penalty charged to cash/fertilizer; record carries `overApplicationPenaltyCents`.
- **Scheduler/Night:** Expired records stop contributing via `isActive` factors each tick.
- **Persisted state/invariants:** Record cap 6 and uptake cap 1.2 bound stacking.
- **Observation:** `amendmentAlerts` emits over-applied (medium) and expiring (low) events.
- **Ledger/NAV:** Penalty posted once with application cost.

## Related findings

- F window (no timing gate); F toolname (alert enabling string).

## Resolved / now-fixed since prior audit

**Confirmed live (source-verified pass):** `recordPrepaidAmendment` (soil-amendments.ts:303-339) lets a treated seed lot carry its biological into planting without a second charge, and shares the same `durationDays` window logic. No stale finding newly resolved in this re-run; open findings are indexed in `findings-and-fixes.md`.

## Evidence class note

All claims here are **source-verified** against current `src/` unless explicitly marked `committed-artifact` (dated reference only) or `historical`. No dispatcher run, `bun test`, full check chain or live provider was executed; no operator authorization for a probe was given, so runtime behavior is **not re-probed**. No fixed-seed 365-day run success is claimed.

Back: [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)
