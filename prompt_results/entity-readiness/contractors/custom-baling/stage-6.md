# Stage 6 — Quality of service and enabling-tool gates

Persona: seed `farmbench-audit-baling-2026`, `standard`, default opening, 365-day horizon. **Source-verified**; no runtime probe.

## Gate summary

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | `hire_contractor` and `manage_forage` are distinct tools |
| Reachable | Pass | spraying/plant/drill immediate hire requires an enabling tool; baling is recorded-only |
| Executed | Pass (source) | contractor path never calls `baleForage` |
| Effective | Pass | curing/moisture/spoilage gates remain farmer-owned |
| Observable + recoverable | Fail | no observation/alerts name "confirm curing / rebook / accept recorded-only cost / cancel" (CB-04) |
| Settled + durable | Pass | recorded-only booking survives Night settlement |
| Repeatable + economical | Pass (source) | caller hay-quality labels cannot override persisted weather/crop state |

## Evidence matrix

| Claim | Exact source symbol (file:line) | Evidence class | Result |
|---|---|---|---|
| Curing/windrow/moisture owned by farmer | `engine/forage.ts:132,448-522` (`baleForage` mints provenance/hay lot from windrow) | source-verified | Pass |
| Contractor hire does not waive curing | `machinery.ts:1239-1316` (no bale branch); `coop-system.ts:321-399` (no bale branch) | source-verified | Pass |
| No caller-supplied hay-quality label reaches state | grep: `grade`/`boundaryId` in booking are written only to tool *data* (`machinery.ts:1172-1173`), not to field/crop/inventory state | source-verified | Pass |
| Enabling-tool gate exists for immediate spray/plant/drill | `machinery.ts:974-993` (`ENABLING_TOOL_REQUIRED`) | source-verified | Pass (baling intentionally exempt — recorded only) |
| Observation names next enabling action | no contractor alerts in `observe-alerts.ts`; `observe.ts:1749` only `allowExternalLabor`; tool description `machinery.ts:893` | source-verified | **Fail (CB-04)** |
| Weather/rain risk remains live | `harvest-moisture.ts` / `forage.ts` moisture and rain gates; not touched by contractor handler | source-verified | Pass |

## Full trace

- **Public tool/action + schema:** `hire_contractor` (baling) and `manage_forage` (`forageToolEntries`) are separate registry entries; `get_machinery_status` exposes quotes but no curing state.
- **Registration/availability predicate:** `registry.ts:498-517`; no prerequisite ties baling hire to a forage windrow (correct — recorded only).
- **Handler:** `machinery.ts:894-1425`; `974-993` enabling-tool gate excludes baling; effect chain leaves `effectNote='recorded'` (`1238`).
- **Engine mutation:** booking/`scheduled` item only; no `forage` seam mutation, no inventory lot, no `moisturePct` write.
- **Scheduler/Night caller:** `labor-system.ts:597` runs `advanceForageNight` independently; `606-611` runs contractor settlement; they do not cross-feed for baling.
- **Persisted state + invariants:** `forage` seam and `scheduled` booking coexist; `assertForageState` (`invariants-extra.ts`) validates only the forage seam.
- **Observation/alert:** `observe.ts:1749 allowExternalLabor`, `observe-views.ts:2372-2384 contractor bookings`, `forage.ts:788` "Forage ready to bale" alert exists but is not tied to a paid bale booking; no recorded-only or curing-window alert — CB-04.
- **Ledger/NAV settlement:** cost posted; feed value created **only** by the farmer's own `baleForage` path (`forage.ts:448-522`), which the hire does not invoke.
- **Exact source symbols:** as in the matrix. Evidence class **source-verified**; design intent in `lat.md/crops.md:75-79` is **committed-artifact** context.

## Stage verdict

Quality gates are **source-verified intact** (the hire honestly records cost only), but the agent-facing next-action disclosure is **not functional** (CB-04).
