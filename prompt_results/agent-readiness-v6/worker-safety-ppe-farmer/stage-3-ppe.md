# Stage 3 — PPE — worker-safety and PPE farmer

**Stage verdict: Fully functional by source.** Evidence: **source-verified**; runtime **not re-probed**.

## Evidence matrix

| Public tool / action | Exact schema | Handler → engine mutation | Night caller | Observation / recovery | Evidence class |
|---|---|---|---|---|---|
| `buy_ppe ppeId=... quantity=...` | item id from `PPE_PROFILES`, integer stock, `MAX_PPE_LINES = 12` | `engine/labour-compliance.ts#buyPPE:441` debits cost, writes stock line | `usablePPEQuantity`/`ppeHazardFactor`/`ppeStatus` consumed by rolls | `get_safety_status` discloses stock and factor | source-verified |

## Complete trace

Item authority, integer stock, cost, line caps, strongest-stock hazard factor and measurable effects on worker/owner Night injury rolls are live (`engine/labor-system.ts#rollInjury`, `engine/safety-system.ts`). No stage-3 finding is open.

No findings raised in this stage. See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional — no still-open finding in `findings-and-fixes.md` maps to this stage. Current relevant symbols: `src/farmbench/engine/workforce.ts#MAX_SPEND_AUTHORITY_CENTS`, `src/farmbench/engine/safety.ts#SAFETY_INCIDENT_COST_CENTS`. Historical stage analysis above is retained; no runtime probe was run.
