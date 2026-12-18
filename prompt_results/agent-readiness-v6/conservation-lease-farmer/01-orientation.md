# Stage 1 — Orientation

**Stage verdict:** **Fully functional** (source-verified). Orientation returns the full status view — bands, valid kinds, clawback previews, duty alerts and per-field enrolled/croppable acres — not merely counts. No open finding.

## Evidence matrix

| Claim | Source symbol / location | Evidence class |
|---|---|---|
| `get_land_enterprise_status` is a single registered read-only tool in the `operations` domain, phase `'*'` | `src/farmbench/tools/registry/land-enterprises.ts#landEnterpriseToolEntries` (order 160, readOnly true) | source-verified |
| Status returns full alerts and terms, not just counts | `src/farmbench/engine/land-enterprises.ts#landEnterpriseStatusView` → `{enrollments, cycles, alerts, bands, validKinds, clawbackPreviews, enrolledAcresByField}` | source-verified |
| Published bands name two kinds, payment per acre, restriction, duty day, payment day | `LAND_ENTERPRISES`, `publishedLandEnterpriseBands` in `land-enterprises.ts` | source-verified |
| Status is projected into the main observation | `src/farmbench/engine/observe.ts#buildObservation` line 596 (`const landEnterprise = landEnterpriseStatusView(state)`) and line 712 (`landEnterprise` field) | source-verified |
| Duty alerts reach the prompt observation slice through the alert aggregator | `src/farmbench/engine/observe-views.ts` line 5057 `...landEnterpriseAlerts(state)` | source-verified |
| `get_profit_levers` publishes the land-enterprise lever with prerequisite tool | `src/farmbench/engine/profit-opportunities.ts#PROFIT_OPPORTUNITIES` lines 214-219 (`id: 'land_enterprise'`, `tool: 'enroll_land_enterprise'`, `requires: 'eligible acres'`) | source-verified |
| Provider schema exposes snake/camel aliases for the read tool's identity args | `src/farmbench/tools/registry.ts#exportToolSchemas`, `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | source-verified |
| Prior audit's claim that status exposes only counts | none in current source; refuted by `landEnterpriseStatusView` | historical → refuted |

## Complete trace

- **Public tool / action and exact schema:** `get_land_enterprise_status` / `get_land_enterprise_status`, `domain: 'operations'`, `phase: '*'`, `readOnly: true`, `order: 160`, `invoke: (state) => ({state, code:'OK', data: landEnterpriseStatusView(state)})`. Its generated `inputSchema` comes from `fallbackArgKeysFor('get_land_enterprise_status')` (no explicit schema, no `REQUIRED_TOOL_ARGS` entry) — see `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` / `#COMMON_TOOL_ARG_KEYS`. `src/farmbench/tools/registry.ts#TOOL_REGISTRY` canonicalizes it.
- **Registration and availability predicate:** imported once into `src/farmbench/tools/registry.ts` line 68 and spread once at line 162; uniqueness asserted by `TOOL_BY_NAME` (lines 907-917). No `available`/`prerequisite` field, so `availableToolsForState` admits it in every phase and opening state. `isAgentAdmitted` (placeholder/agentSafe) passes.
- **Handler:** `landEnterpriseStatusView` (pure reader, no mutation).
- **Engine mutation:** none.
- **Scheduler / Night caller:** none (read-only).
- **Persisted state and invariants:** reads `state.extendedSystems.landEnterprises`; `assertLandEnterpriseState` validates the same seam in `src/farmbench/engine/state/invariants-extra.ts` (called from `invariants.ts` line 152).
- **Observation / alert:** full view attached to `Observation.landEnterprise` and alerts appended through `observe-views.ts#projectAlerts`.
- **Ledger / NAV settlement:** none (read-only). `landEnterpriseReceivable` is a separate NAV memo bucket (see [07-profit-and-repeatability.md](07-profit-and-repeatability.md)).
- **Exact source symbols:** `landEnterpriseToolEntries#get_land_enterprise_status`, `landEnterpriseStatusView`, `publishedLandEnterpriseBands`, `landEnterpriseAlerts`, `buildObservation`, `profit-opportunities.ts#PROFIT_OPPORTUNITIES`.

## Checks

- **Valid kinds discoverable:** yes — `validKinds: landEnterpriseValidKinds()` and `bands: publishedLandEnterpriseBands()` are in the returned view; the `UNKNOWN_PRODUCT` rejection also returns both (`land-enterprises.ts` tool handler lines 33-42).
- **Payment bands discoverable:** yes — 6,500 c/acre (conservation, `gov_payments`, stewardship duty day 120, payment day 30) and 2,500 c/acre (hunting, `other_income`, safety duty day 90, payment day 60).
- **Restrictions discoverable:** yes — `restrictsCropping: true|false` in each band; `enrolledAcresByField` publishes `croppableAcres` per field.
- **Duty dates discoverable:** yes — `dutyDueDay` published per band and `landEnterpriseAlerts` renders `... due day N on <field>`.
- **Active enrollments / clawback previews discoverable:** yes — `enrollments` and `clawbackPreviews` in the view; `landEnterpriseClawbackPreviewCents` computes 20% of annual payment.
- **Status returns full alerts and terms vs counts:** full data (the prompt's specific concern is satisfied).
- No runtime probe was performed; all claims are source-derived.
