# Stage 1 - Orientation

Question: does status expose the coverage ladder, producer premium, projected price, APH
basis and the claim deadline before purchase?

## Evidence matrix

| Item | Surface | Source symbol | Evidence |
| --- | --- | --- | --- |
| Coverage ladder | `get_insurance_status.coverageBasis.coverageLadder` | `Object.keys(RMA_CROP_PROFILES.corn.producerPremiumCentsPerAcre)` → `[65,75,80,85]` | `src/farmbench/tools/registry/observe.ts:1263-1267` | source-verified |
| Producer premium | not exposed before purchase | `producerPremiumCentsPerAcre` only reached inside `enroll_insurance` | `src/farmbench/tools/registry/insurance.ts:390-394` | source-verified |
| Projected price | not exposed before purchase | `RMA_CROP_PROFILES[crop].projectedPriceCentsPerBu` | `src/farmbench/tools/registry/insurance.ts:307`, `:387` | source-verified |
| APH basis | not exposed before purchase | `profile.aphBuPerAcre` / `aphYieldFromHistory` | `src/farmbench/tools/registry/insurance.ts:364-374` | source-verified |
| Claim deadline | `get_insurance_status.rmaDeadlines` + alert feed | `RMA_INSURANCE_DEADLINES` (`salesClosing 74`, `acreage 196`, `premium due 227`, `dec10 344`) | `src/farmbench/tools/registry/observe.ts:1254`; `src/farmbench/engine/observe-alerts.ts:626-656` | source-verified |
| Policy/claim read | `get_insurance_status.policies` with `holdActive`/`holdCleared` | persisted `InsurancePolicy` spread | `src/farmbench/tools/registry/observe.ts:1196-1206` | source-verified |
| Pre-purchase preview | none | `enroll_insurance` commits; insurance is not a dry-run domain | `src/farmbench/tools/registry.ts:218-230` | source-verified |
| APH provenance readout | `coverageBasis.policies[].aphSource` / `aphHistory` | hard-coded `'rma_profile'` / `[]` | `src/farmbench/tools/registry/observe.ts:1274-1290` | source-verified |

## What works

- The RMA calendar is published on the status tool and mirrored as dated alerts
  (`insurance:rma:sales_closing`, `:acreage_report`, `:premium_due`, `:dec10_cutoff`)
  with enabling tools, so an agent can see the claim deadline before it buys.
- The coverage ladder (65/75/80/85) is visible, and a per-policy row reports coverage
  level, guarantee bu/acre (`aph * coverageLevel`), subsidy share and premium source.
- Persisted claim fields (`claimLossDay`, `claimReportedDay`, `adjusterHoldUntilDay`)
  flow through with derived `holdActive` / `holdCleared`, so an agent can tell whether a
  claim is still inside the adjuster hold.

## What is broken or missing

- **No quote surface.** Before buying, the agent cannot read the projected price, the
  harvest price, the APH actually used, the producer premium or the resulting guarantee
  for a crop/coverage. `enroll_insurance` has no `quote`/`dry_run` action and the
  insurance domain is excluded from the public dry-run wrapper
  (`src/farmbench/tools/registry.ts:218-230`), so the only way to learn the terms is to
  buy the policy or read the source/docs. The status tool only reports policies that
  already exist.
- **Stale coverage note.** `coverageBasis.note` states "APH is the catalog crop profile
  constant; no multi-year production history is modeled"
  (`src/farmbench/tools/registry/observe.ts:1268`), but enrollment now averages persisted
  harvest history when at least four years exist
  (`src/farmbench/tools/registry/insurance.ts:364-374`). The readout also hard-codes
  `aphHistory: []` and `aphSource: 'rma_profile'` even though the policy persists
  `aphHistoryYears` (`src/farmbench/engine/insurance-engine.ts:245-246`). An agent
  reading status would conclude its history is ignored when it is not (or vice versa).
- **Claim counts not reported.** The tool description promises "recorded claim counts",
  but the crop-policy row carries no claim count, only per-policy claim fields and
  hold booleans (`src/farmbench/tools/registry/observe.ts:1196-1206`).

## Verdict for this stage

Partially functional: deadlines and post-purchase status are exposed; the pre-purchase
pricing/APH/premium basis is not, and the published APH note contradicts the enrollment
path.

## Fixes

1. Add `action=quote` (read-only) to `enroll_insurance`, or include a per-crop
   `rmaProfile` block in `get_insurance_status` (projected/harvest price, APH basis and
   source, producer premium by coverage, guarantee $/acre, final planting day, claim
   cutoff). Keep caller-supplied price/APH out of it.
2. Derive `coverageBasis.policies[]` from the policy itself:
   `aphSource = policy.aphHistoryYears ? 'harvest_history' : 'rma_profile'`, and publish
   `aphHistoryYears` instead of an empty array; fix the note.
3. Add `claimCount` (filed, settled, denied) per policy to the status row, or drop the
   claim-count promise from the description.

## Regression scenarios

- Positive: a fresh farm with no policies gets a quote for corn at 80% whose guarantee
  equals `APH x 0.80 x projectedPrice` and whose premium equals
  `rmaProducerPremiumCentsPerAcre('corn', 80) x acres`.
- Negative: a caller-supplied `aph`/`projectedPriceCents` in the quote request is echoed
  as ignored and never changes any quoted number.
