# Stage 1 — Catalog identity (conservation easement)

Verdict: **Fully functional** [source-verified].

The easement row is a code authority in `src/farmbench/engine/land-enterprises.ts#LAND_ENTERPRISES` (lines 59–68): `conservation_easement`, label "Conservation easement", `annualPaymentCentsPerAcre: 6_500`, `restrictsCropping: true`, `accountId: 'gov_payments'`, `notice: 'Easement Stewardship'`, `dutyDueDay: 120`, `paymentDueDay: 30`. `EARLY_EXIT_CLAWBACK_SHARE = 0.2` (line 109). `publishedLandEnterpriseBands()` (81–103) exposes the band, clawback share, duty/payment days and the honest `paymentAuthority: 'enrollment'` label. `isLandEnterpriseId` (112–114) gates the tool's `kind` argument against the same authority. Exactly one easement row and one enrollment tool exist for this entity.

## Complete trace

| Gate | Public tool | Handler | Mutation | Night caller | Observation | Ledger effect | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|
| Exposed | `get_land_enterprise_status` (read-only, order 160), `enroll_land_enterprise` (order 158) | `landEnterpriseToolEntries` invoke → `landEnterpriseStatusView` | none (read-only) | none | bands include rate, clawback share, duty day, payment day, `paymentAuthority` | none | `LAND_ENTERPRISES`, `publishedLandEnterpriseBands`, `isLandEnterpriseId`, `EARLY_EXIT_CLAWBACK_SHARE` | source-verified |
| Reachable | canonical standard opening with plantable fields | `kind` validated by `isLandEnterpriseId` | none | none | `validKinds` from `publishedLandEnterpriseBands` | none | `land-enterprises.ts:60-68,81-103,112-114`; `landEnterpriseValidKinds():718` | source-verified |
| Available | `phase: 'M/A/E'` and read-only `phase: '*'` | `TOOL_REGISTRY` assembly | none | none | four registered tools (enroll, terminate, honour-duty, status) | none | `tools/registry.ts:68,162,844`; `registry/land-enterprises.ts:19-140` | source-verified |

## Evidence matrix

| Claim | Source symbol | Evidence class | Status |
|---|---|---|---|
| Easement loads from code authority at 6,500¢/acre/year, `restrictsCropping: true`, `gov_payments` | `land-enterprises.ts#LAND_ENTERPRISES:60-68` | source-verified | pass |
| Duty day 120 and payment day 30 are published | `land-enterprises.ts:66-67`, `#publishedLandEnterpriseBands:100` | source-verified | pass |
| Clawback share is the published 20% | `land-enterprises.ts#EARLY_EXIT_CLAWBACK_SHARE:109` | source-verified | pass |
| One enrollment tool and one status tool registered with complete invoke paths | `registry/land-enterprises.ts:19-140`, `tools/registry.ts:844` | source-verified | pass |
| Schema completeness caveat (no declared `required`) | `tools/registry.ts#withRequiredArgs:738-745`; `input-schema-fallbacks.json` `enroll_land_enterprise` key list | source-verified | see CE-07 (Low) |
| Reference manifest schema (broad, stale: `benchmarkRevenueCentsPerAcre`, `conservationCompliant`, no `required`) | `docs/reference/tools/operations-9.json:746-821` | committed-artifact | dated only — not used for current status |

No finding is specific to catalog identity. The payment-day caveat and schema caveat are recorded in Stages 4 and 3 respectively.
