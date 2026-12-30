# Stage 5 — Rejection taxonomy

**Goal:** verify the current blocking reasons and trace every label cut to its actual booked/priced/rejected path through the public `spray_field` tool.

## Evidence matrix

| Claim under test | Source result | Evidence |
|---|---|---|
| Public booking blocks exactly `PHI`, `REI`, `PLANT_BACK`, `BUFFER` | **not exact**: `BLOCKING_LABEL_REASONS` also includes `CROP_UNLABELED` | `source-verified`: `work-order-label-checks.ts:278-286` |
| Public handler has additional blocks outside the label-policy set | yes: `LABEL_RATE_EXCEEDED`, `PRECONDITION_FAILED` (drift risk), scout/threshold, duplicate, zone, funds | `source-verified`: `registry/field-work.ts:368-452`; `registry-work-orders.ts:2001-2400` |
| Standard policy prices rate/wind/drift/inversion/rainfast/temperature/pollinator/stage/annual/RUP | partially: rate and wind/drift also pre-block at the public handler | `source-verified`: F-05 |
| Strict policy blocks stage/pollinator/max-rate/annual/RUP/wind/drift/rainfast/inversion | yes, **but not `TEMPERATURE` or `STAGE_WINDOW`** | `source-verified`: `STRICT_BLOCKING_LABEL_REASONS` (`:301-312`) omits both |
| Rejection is non-destructive (no state change) | yes | `source-verified`: all reject paths return the input `state`; `applySprayLabelChecks` is only run after blocks pass; `invokeToolCore` rejects before commit |
| Rejection codes are registered | yes | `source-verified`: `tools/tool-codes.ts`; dispatcher rejects unregistered returned codes as `HARNESS_ERROR` (`runner/dispatcher.ts:1615-1630`) |
| Rejection names an enabling tool | partial | most blocks carry `enablingTool`; `PHI`/`REI`/`PLANT_BACK`/`BUFFER` block payloads carry only `productId/fieldId/blocks[]` (`registry-work-orders.ts:2300-2345`) — see F-16 |

### Full reason mapping (16 `LabelViolationReason` values)

| Reason | Default (`standard`) | `strict` | Public handler pre-block |
|---|---|---|---|
| `PHI` | block | block | only when `harvestDay` derived from pending harvest or caller-supplied |
| `REI` | block | block | only when `hoursSinceApplication` derived from `field.rei` or caller-supplied; `field.rei` is never set on zoned path (F-01) |
| `PLANT_BACK` | block | block | only when `plantBackKnown`; field stamp is never set on zoned path (F-01) |
| `BUFFER` | block | block | derived 400 m neighbour makes it pass in default scenario (F-03) |
| `CROP_UNLABELED` | block | block | reachable via `fungicide-blight` on non-potato; unknown label also maps here |
| `STAGE_CUTOFF` | priced | block | — |
| `STAGE_WINDOW` | priced | **priced** (not in strict set) | — |
| `POLLINATOR` | priced | block | — |
| `MAX_RATE` | priced (below boundary) | block | **always blocked** (`LABEL_RATE_EXCEEDED`) at public handler (`field-work.ts:404-421`) |
| `ANNUAL_RATE` | priced | block | — |
| `RUP_UNCERTIFIED` | priced | block | — |
| `WIND_SPEED` | priced | block | drift-risk advisory gate can also return `PRECONDITION_FAILED` |
| `DRIFT_OFF_TARGET` | priced | block | same drift-risk gate |
| `INVERSION` | priced | block | — |
| `RAINFAST` | priced | block | — |
| `TEMPERATURE` | priced | **priced** (not in strict set) | — |

## Complete trace

- **Reason type:** `LabelViolationReason` (`application-constraints.ts:107-124`), 16 values; `ALL_LABEL_REASONS` is the canonical order.
- **Policy partition:** `sprayLabelPolicy` (`application-constraints.ts:186-202`) classifies `LEGAL_MIRROR_LABEL_REASONS` (`PHI`, `REI`, `PLANT_BACK`, `BUFFER`, `CROP_UNLABELED`), `COMPLIANCE_CRITICAL_LABEL_REASONS` (`POLLINATOR`, `MAX_RATE`, `RUP_UNCERTIFIED`, `INVERSION`) and strict additions. The tool layer keeps its own `BLOCKING_LABEL_REASONS` / `STRICT_BLOCKING_LABEL_REASONS` (`work-order-label-checks.ts:278-312`) which differ: `STRICT_BLOCKING_LABEL_REASONS` omits `TEMPERATURE` and `STAGE_WINDOW` even though `STRICT_POLICY_LABEL_REASONS` also omits temperature (and `sprayLabelPolicy` lists `INVERSION`, etc.).
- **Pure checker:** `checkApplicationLabel` first refusal; `applicationViolationReasons` returns the full list in evaluation order (`WIND_SPEED`, `DRIFT_OFF_TARGET`, `INVERSION`, `RAINFAST`, `TEMPERATURE`, `MAX_RATE`, `ANNUAL_RATE`, `RUP_UNCERTIFIED`, `STAGE_CUTOFF`, `CROP_UNLABELED`, `STAGE_WINDOW`, `PLANT_BACK`, `POLLINATOR`, `BUFFER`, `PHI`, `REI`).
- **Booking path:** `createSprayWorkOrder` calls `checkZoneSprayBlocks` (or `checkStandardSprayBlocks`) with the full reasons filtered by `isBlockingLabelReason`; surviving cuts go to `applySprayLabelChecks`, which records violations and returns warnings. The handler's `LABEL_RATE_EXCEEDED` and `PRECONDITION_FAILED` run earlier.
- **Rejection payload:** `{ code: 'LABEL_VIOLATION', data: { productId, fieldId, blocks: [{ zoneId, reason, detail? }] } }`; no enabling tool is attached.
- **Night consequence:** each recorded violation is drawn in `inspectionLotteryNight` (10% base, +15% per prior same-kind caught) and fined per `INSPECTION_FINE_CENTS` (`compliance.ts:870-896`); a caught violation also calls `recordViolationReputation`.
- **Observation:** `get_observation.labelGateInputs.reasons` publishes the first refusal with `enablingTool: 'get_spray_stop_status'`.
- **Evidence class:** `source-verified`.

## Verdict

**Functional in source, with contract drift.** The pure checker and public policy map every reason to a deliberate path; the prompt's "exactly PHI, REI, PLANT_BACK, BUFFER" is stale (five, including CROP_UNLABELED) and the public handler adds non-label blocks (rate, drift risk, scouting). `TEMPERATURE`/`STAGE_WINDOW` are never strict blocks; rejection payloads lack enabling-tool hints. Related findings: F-03, F-05, F-16.

