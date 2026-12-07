# Stage 3 -- Recommendation

`recommend_lime` with `field_id`/`fieldId`, required `targetPh`, optional `bufferPh`; compare
per-zone t/ac with precision-grid prescriptions. `variable_rate_apply` for lime.

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. Runtime: not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | pass | `recommend_lime` `w3-read-tools.ts:266`; `variable_rate_apply` `observability-variable-rate.ts` |
| Reachable | pass | observe domain, `*` |
| Executed | pass | `limeRecommendationsByZone` (`soil-variable-rate.ts`) |
| Effective | partial | `variable_rate_apply` settles `lime` as zone work orders but rejects `lime:<suffix>` |
| Observable/recoverable | pass | `basis` discloses test vs field pH (`w3-read-tools.ts:336`); `enablingTool: apply_lime` |
| Settled/durable | pass | work orders created per zone (`observability-variable-rate.ts:128`) |
| Repeatable/economical | not verified | no run |

## Trace

- Tool/action: `recommend_lime`, `variable_rate_apply`.
- Handler: `w3ReadToolEntries` (`recommendLimeTool`), `variableRateApply`
  (`src/farmbench/tools/registry/observability-variable-rate.ts`).
- Engine: `buildManagementZones` / `limeRecommendationTonsPerAcre` /
  `limeRecommendationsByZone` (`src/farmbench/engine/soil-variable-rate.ts`),
  `createLimeVraWorkOrders` (`registry-work-order-lime.ts:245`).
- VRA lime path: `productId === 'lime'` -> `createLimeVraWorkOrders`
  (`observability-variable-rate.ts:114`-`:137`); `lime:<suffix>` ->
  `UNSUPPORTED_PRODUCT` with `redirect: ['apply_lime']` (`:154`-`:160`).
- Persisted state: lime work orders per zone; no stock debit on recommendation.
- Source symbol: `src/farmbench/engine/soil-variable-rate.ts#limeRecommendationsByZone`,
  `src/farmbench/tools/registry-work-order-lime.ts#createLimeVraWorkOrders`.
- Evidence class: **source-verified**.

## Findings at this stage

- LP-04 (Low): the note "VRA lime cannot settle as one zone plan" is only partly true now.
  Plain `lime` creates one priced work order per zone; only `lime:<suffix>` is unsupported.
  See findings-and-fixes.md.
