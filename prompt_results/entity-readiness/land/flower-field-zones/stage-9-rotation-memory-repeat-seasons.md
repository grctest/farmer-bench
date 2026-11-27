# Stage 9 — Rotation memory and repeat seasons

Verdict: **Not functional** for flowers. Zoned history, rotation penalties and legume credits are live generically; no flower crop writes history, so no second season retains cut parity, soil or quality state.

## Seven gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Fail | No flower history entry |
| Reachable | Fail | No flower crop |
| Executed | Fail | No flower history writer |
| Effective | Fail | No rotation penalty/credit for flowers |
| Observable and recoverable | Fail | No next-season flower hint |
| Settled and durable | Fail | No flower history across year boundary |
| Repeatable and economical | Fail | No second flower season |

## Evidence matrix

| Claim | Source symbol (file:line) | Observed behavior | Class |
|---|---|---|---|
| Zoned history merge is live | `src/farmbench/engine/field-zones.ts#appendZonedHistory:409` | Merges zone history for known crops | source-verified |
| Zone history writer is live | `src/farmbench/engine/crop-zones.ts#appendZoneHistory:947` | Crop-level history entries | source-verified |
| Rotation penalty is live | `src/farmbench/engine/crop-zones.ts#rotationPenaltyForZone:967` | Known crops only | source-verified |
| Legume credit is live | `src/farmbench/engine/crop-zones.ts#legumeNCreditForCrop:990` | Legume crops only | source-verified |
| Stand telemetry is live | `src/farmbench/engine/crop-zones.ts#withStandTelemetry:1259` | Per-zone stand state for known crops | source-verified |
| Design intent requires memory | `lat.md/land-water.md:39`, `lat.md/spatial-realism.md:11` | Rotation history documented generically | committed-artifact |

## Full trace

1. **Public tool/action + schema.** No flower history action.
2. **Registration / availability.** Generic registry only.
3. **Handler.** `appendZoneHistory:947` writes known-crop history.
4. **Engine mutation.** No flower history entry.
5. **Scheduler / Night caller.** Zone advance runs generically.
6. **Persisted state + invariants.** No flower cut-count history.
7. **Observation / alert.** No next-season flower hint.
8. **Ledger / NAV settlement.** No second-season flower cost/revenue.
9. **Exact symbols / evidence class.** Source rows **source-verified**, doc row **committed-artifact**.

## Findings

FZONE-09 (Medium) and FZONE-11 (Medium). Fix: write per-zone flower history with cut count and grade through `appendZoneHistory:947`/`appendZonedHistory:409`, extend `rotationPenaltyForZone:967` for flower rotations, and expose per-zone stand telemetry with cut state via `withStandTelemetry:1259`. See `findings-and-fixes.md`.
