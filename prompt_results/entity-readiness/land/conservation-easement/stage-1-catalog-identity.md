# Stage 1 — Catalog identity

**Question:** does the conservation-easement row in `LAND_ENTERPRISES` load with its annual rate, duty day and term from the state authority, and is exactly one enterprise row and one enrollment tool exposed with a complete schema?

**Stage verdict: Pass (exposed) with a schema-completeness finding (CE-08).**

## Complete trace

| Element | Current implementation | Evidence class |
|---|---|---|
| Enterprise authority | `LAND_ENTERPRISES.conservation_easement` — `label: 'Conservation easement'`, `annualPaymentCentsPerAcre: 6_500`, `restrictsCropping: true`, `accountId: 'gov_payments'`, `notice: 'Easement Stewardship'`, `dutyDueDay: 120`, `paymentDueDay: 30` | source-verified (`src/farmbench/engine/land-enterprises.ts:59-80`) |
| Read-side authority | `publishedLandEnterpriseBands()` exposes `id`, `label`, `annualPaymentCentsPerAcre`, `restrictsCropping`, `notice`, `earlyExitClawbackShare`, `dutyDueDay`, `paymentDueDay`, `paymentAuthority: 'enrollment'` | source-verified (`land-enterprises.ts:81-103`) |
| Closed vocabulary | `isLandEnterpriseId` uses `Object.hasOwn(LAND_ENTERPRISES, value)` | source-verified (`land-enterprises.ts:113`) |
| Term | `enrollLandEnterprise` writes `expiresYearIndex: clock.yearIndex` (one field-year) | source-verified (`land-enterprises.ts:274-279`) |
| Public tool (enroll) | `enroll_land_enterprise`, domain `operations`, phase `M/A/E`, strict kind gate returning `UNKNOWN_PRODUCT` plus `validKinds`/`bands` | source-verified (`src/farmbench/tools/registry/land-enterprises.ts:21-74`) |
| Registry wiring | `landEnterpriseToolEntries` spread into `orderedTools` → `TOOL_REGISTRY` | source-verified (`src/farmbench/tools/registry.ts:163`, `:882-945`) |
| Public read tool | `get_land_enterprise_status`, phase `*`, `readOnly: true`, returns `landEnterpriseStatusView` | source-verified (`registry/land-enterprises.ts:138-153`) |
| Observation surface | `buildObservation` includes `landEnterprise: landEnterpriseStatusView(state)` | source-verified (`src/farmbench/engine/observe.ts:837`, `:954`) |
| Ledger effect | none at catalog identity stage | source-verified |

## Gate results

| Gate | Result | Evidence |
|---|---|---|
| Exposed — one enterprise row | Pass | `LAND_ENTERPRISES` has exactly two keys; `conservation_easement` is one row with rate, duty day, restriction flag and notice. |
| Exposed — one enrollment tool, complete schema | **Partial** | Tool and handler exist; generated `inputSchema` has no `required` list and no `kind` enum. The committed reference artifact shows the same missing `required` (`docs/reference/tools/operations-12.json`, committed-artifact). |
| Reachable | Pass | Any owned or live-leased field is admissible (`hasActiveLandTenure`, `land-enterprises.ts:191-220`), and the tool is phase-available `M/A/E`. |

## Evidence matrix

| Check | Result | Class |
|---|---|---|
| `LAND_ENTERPRISES.conservation_easement` rate/duty/restriction | Present and consistent with `lat.md/land-water.md` (6,500 c/ac, day 120, restricts cropping) | source-verified |
| `publishedLandEnterpriseBands` returns the row | Present | source-verified |
| Exactly one enrollment tool for this kind | `enroll_land_enterprise` only; `terminate_land_enterprise`, `honour_land_enterprise_duty`, `get_land_enterprise_status` are adjacent lifecycle tools | source-verified |
| Schema completeness | **Gap** — no `required`, no `kind` enum, no field descriptions; validation happens inside the handler | source-verified + committed-artifact |
| Schema acceptance of camelCase | `TOOL_ARG_ALIASES` maps `field_id → fieldId`; fallback tool arg list contains `kind`, `acres`, `field_id`, `fieldId` | source-verified (`registry-types.ts:270-...`, `input-schema-fallbacks.json`) |

## Notes

- The published bands expose `paymentAuthority: 'enrollment'`, which truthfully describes current behaviour (payment is booked by the enrollment call, not by a scheduled Night posting). This is why the published `paymentDueDay` does not describe an actual event (see Stage 4 / CE-03).
- `lat.md/land-water.md` (lines 122-124) matches the source: easement 6,500 c/acre, `restrictsCropping: true`, day-120 stewardship duty, 0.2 clawback share.

**Post-implementation note (2027-01-01):** Stage verdict is now **Pass**. `enroll_land_enterprise` publishes a closed schema: required clauses for `fieldId`/`field_id`, `kind` and `acres`, a `kind` enum built from `publishedLandEnterpriseBands()`, `acres` with `exclusiveMinimum: 0`, and per-argument descriptions. An unpublished kind is rejected at the dispatcher boundary with `VALIDATION_ERROR` that carries the published vocabulary (CE-08 closed). Evidence: `tests/unit/engine/land-enterprises.test.ts` (dispatcher rejection) and `tests/land-enterprise-gates.test.ts` (schema-required test).
