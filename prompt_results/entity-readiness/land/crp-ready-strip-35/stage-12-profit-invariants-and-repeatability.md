# Stage — Profit, invariants and repeatability — CRP-ready strip 35 — Partially functional

Audited against current `src/` for entity `crp_ready_strip_35`. Evidence classes: SV=source-verified, CA=committed-artifact, RP=runtime-probed, H=historical. Runtime was not re-probed; no dispatcher path is claimed to succeed.

## Evidence matrix

| Claim | Evidence | Source symbol | Result |
|---|---|---|---|
| Tick/Night settlement and invariants live | SV | `engine/tick.ts#runTick; invariants.ts#assertStateInvariants` | PASS |
| NAV includes parcel assets and obligations once | SV | `scoring.ts#computeNav/#computeDetailedNav` | PASS |
| Second-season persistence of soil/history/zones/tenure | SV | `field-state.ts; field-history.ts; field-zones.ts` | PASS by source traversal |
| Fixed-seed economic viability isolated to parcel | SV/CA | `docs/reference/scripted-year-baseline.json` | NOT ESTABLISHED — whole-farm baseline only; runtime not re-probed |

## Complete trace

- **Tool**: No single profit tool; the loop is composed of land, crop and finance tools.
- **Schema**: All argument aliases admitted; no caller-supplied economics survive into settlement.
- **Availability**: A correct agent can reach buy/lease, improve, plant/harvest and sell through the phase clock.
- **Handler**: Work orders and Night drivers mutate state; `runTick` advances the four-phase clock.
- **Mutation**: State persists across ticks, phases and the year boundary; snapshots survive.
- **Night**: financial-lifecycle.ts, lending-night.ts and crop-completion Night systems post settlement.
- **State**: `assertStateInvariants` holds for the traversed paths; no history-ordering guard (L-06).
- **Observation**: Score and NAV are observable; alerts disclose enabling tools.
- **Ledger**: Each action posts once; no double-post path found in the audited seam.

## Open findings for this stage

- `L-03` (see `findings-and-fixes.md`)
- `L-06` (see `findings-and-fixes.md`)

## Regression scenarios

- **Positive:** a correctly formed action reaches the handler, mutates the expected state once and is observable in the next read/NAV.
- **Negative:** a forged price, wrong crop, insufficient cash, invalid zone or blocked precondition is refused with a specific non-destructive code and a disclosed enabling tool.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Partially functional — L-03 no parcel-attributable margin**. Current authority/authorities: `scoring.ts#computeNav`, `no parcel-attributable margin`. No dispatcher probe, live provider, `bun test` or full suite was run.
