# Stage 2 — Acres removed (conservation easement)

Verdict: **Partially functional** [source-verified].

`croppingAcresForLandEnterprise(field)` (`land-enterprises.ts:36-41`) is live and returns `max(0, acres − enrolledAcres)`. It is consumed by:
- `land-enterprises.ts#croppingAcresZoneIds:43-56` → `agronomy.ts:2106-2125` (zoned crop development skips zones beyond croppable acres);
- `agronomy.ts#cropFullyCommittedForField:1245-1252`, which gates the agronomy tick (`:1334`) and zoned development (`:2094`) — a fully committed field (`enterpriseUse !== undefined && croppable <= 0`) develops no crop;
- `landEnterpriseStatusView(...).enrolledAcresByField:759-771`, which publishes `croppableAcres`.

For a **full-field** enrollment this satisfies "removes acres from cropping": `enrollLandEnterprise` sets `field.enterpriseUse = 'conservation_easement'` and `field.enrolledAcres` (`:276-292`), and the standard plant handler refuses that field with `PRECONDITION_FAILED` / `terminate_land_enterprise` (`registry-work-order-planting.ts:678-688`).

For a **partial-field** enrollment it fails. `enterpriseUse` is set only when committed acres leave `croppable <= 0` (`land-enterprises.ts:279-289`). The standard plant handler then gates only on `enterpriseUse` and requires `acres === field.acres` (`registry-work-order-planting.ts:942-949`), so a 40-of-100-acre easement still plants and harvests all 100 acres. The intended croppable-acre gate exists but is **dead**: `zone-fanout.ts#rejectOversizedCroppingOrder:33-54` only runs when a `croppingAcresField` is supplied, and its only external callers — `planPlantFanout` (`registry-work-order-planting.ts:1946`) and `planHarvestFanout` (`registry-work-order-harvest.ts:700`) — never pass it. This is finding **CE-06 (High)**.

`soil.ts#coverFractionForField:1383-1391` and `#nitrateLeachingKgHa:494-517` are live conservation-effect helpers (callers in `agronomy-field-weather.ts:300`, `soil.ts:611`, `observe-views.ts:3672`, `observability.ts:2552,2698`) but they read `cropStand`/residue, never `enterpriseUse` or `enrolledAcres`. They are therefore **not** easement-driven; no physical conservation effect is wrongly claimed here (source-verified).

## Complete trace

| Stage gate | Public tool | Handler | Mutation | Night caller | Observation | Ledger effect | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|
| Effective (full enrollment) | `enroll_land_enterprise`, `schedule_work_order` plant/harvest | `enrollLandEnterprise`; `createAgronomySystem.run` | `field.enrolledAcres`, `field.enterpriseUse` (full only) | agronomy tick: `cropFullyCommittedForField` returns field unchanged | `enrolledAcresByField.croppableAcres`, field `enterpriseUse` | none from acre removal | `land-enterprises.ts:36-41,276-292`; `agronomy.ts:1245-1252,1334,2094` | source-verified |
| Effective (zoned realism) | same | `createZonedPlantingWorkOrder`, `advanceAllZones` | zones beyond croppable skipped in development | agronomy tick | `croppingAcresZoneIds` | none | `zone-fanout.ts:43-56`; `agronomy.ts:2106-2125` | source-verified |
| Effective (standard, partial) | plant / harvest work order | `registry-work-order-planting.ts:942-949`; `registry-work-order-harvest.ts:700` | full-field `cropStand` planted despite `enrolledAcres` | agronomy tick develops crop (not fully committed) | none about committed acres at plant time | crop revenue on enrolled acres | `registry-work-order-planting.ts:678,942`; `zone-fanout.ts:33-54,192-215,269-295` | source-verified — **CE-06** |

## Evidence matrix

| Claim | Source symbol | Evidence class | Status |
|---|---|---|---|
| Croppable acres = acres − enrolledAcres, floored at 0 | `land-enterprises.ts#croppingAcresForLandEnterprise:36-41` | source-verified | pass |
| Fully committed field skips crop development in both tick paths | `agronomy.ts#cropFullyCommittedForField:1245-1252` used at `:1334` and `:2094` | source-verified | pass |
| Full enrollment refuses planting via `enterpriseUse` gate | `registry-work-order-planting.ts:678-688` | source-verified | pass |
| Partial enrollment still plants full field (no `enterpriseUse`, full-area requirement) | `land-enterprises.ts:279-289`; `registry-work-order-planting.ts:942-949` | source-verified | **CE-06 (High)** |
| Croppable-acre plant/harvest gate has no live field supplier | `zone-fanout.ts:33-54,192-215,269-295`; `registry-work-order-planting.ts:1946`; `registry-work-order-harvest.ts:700` | source-verified | **CE-06 (High)** |
| Soil cover/leaching helpers live but not easement-driven | `soil.ts:1383-1391,494-517` and callers | source-verified | pass (no false claim) |

## Resolved since prior audit

None specific to Stage 2. The prior report did not examine partial-acre enrollment; CE-06 is a new finding from this re-audit.
