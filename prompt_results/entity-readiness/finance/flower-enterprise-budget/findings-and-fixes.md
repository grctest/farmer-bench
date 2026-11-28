# Findings and fixes — flower enterprise budget

Severity: **Critical** (core-loop blocker / state corruption / mint / harness crash), **High** (advertised capability dead, materially misleading, exploitable, major compliance gap), **Medium** (partial mechanic, hidden state, material agent friction), **Low** (localized schema/document/helper drift).

All five findings re-derived on 2026-11-28; none resolved by recent commits. The prompt's premise that "current source has no flower enterprise" is itself stale and is recorded as audit-input drift, not a code defect.

| ID | Severity | Class | Status | Summary |
|---|---|---|---|---|
| FBE-01 | High | source-verified | open | Prompt premise stale: the flower enterprise exists |
| FBE-02 | High | source-verified | open | No integrated per-cut budget result |
| FBE-03 | High | source-verified | open | Margin invisible to the agent |
| FBE-04 | Medium | source-verified | open | No per-cut cost posting for labour/hire/cooler/packing/cull |
| FBE-05 | Medium | source-verified | open | No flower cooler/grading asset in NAV |

## Finding detail

### FBE-01 — Prompt premise is stale: the flower enterprise exists

**Severity: High (audit-input drift, not a code defect). Status: open. Class: source-verified.**

The prompt asserts "current source has no flower enterprise, no bunch revenue and no per-cut flower cost stack." Current source contradicts this: `cut_flowers.json`/`sunflower_flowers.json` carry `category:'flowers'`, `yield_ceiling.unit:'bunch/ac'`, `base_price.unit:'bunch'`; `flower-contract.ts:7,25,33,130,162` defines the two-crop repeat-cut enterprise; `flower-quality.ts` grades and decays lots; `markets.json:91` publishes `florist_direct`; `market-channels.ts:463-532` enforces unit/grade gates. Recording "no enterprise" as a Critical code finding would be false.

- **Exact fix**: update the audit prompt premise to "the enterprise exists but its bottom-line budget is not integrated"; keep the High bar for the genuinely missing seams below.
- **Positive regression**: assert both crop ids are in `FLOWER_CROP_IDS` and catalog price unit is `bunch`; a graded bunch lot settles via `sell_direct`.
- **Negative regression**: oilseed `sunflower` remains `lb` and is refused by florist channels.

### FBE-02 — No integrated per-cut flower enterprise budget result

**Severity: High. Status: open. Class: source-verified.**

`economics.ts:167-200 cropEconomicIndicators` produces a catalog paper gross/seed/nitrogen margin; `grossRevenueCentsPerAcre:61-80` yields 78,000,000¢/ac for `cut_flowers` (12,000 x 650) and 48,600,000¢/ac for `sunflower_flowers` (5,400 x 900). These are ceiling x price illustrations, not realised per-cut cash minus costs. No tool or engine helper computes `flower_enterprise_budget` from four cuts, per-cut costs and demand-capped sales.

- **Exact fix**: add `engine/flower-enterprise.ts#flowerEnterpriseBudget(state, cropId, yearIndex)` summing per-cut graded revenue from `settledLotPriceCents` and per-cut costs from a new accumulator, exposed through `tools/registry/quotes.ts#getFlowerEnterpriseBudget` (`phase:'*'`, `readOnly:true`).
- **Positive regression**: four cuts with known sales/costs reconcile to the published net margin exactly once.
- **Negative regression**: a cull lot or unsold bunch cannot be counted as florist-a revenue or zero-cost.

### FBE-03 — Margin invisible to the agent

**Severity: High. Status: open. Class: source-verified.**

`observe.ts#buildObservation` contains no flower revenue, cost, cull-share, demand-headroom or margin field; the only `flower` match is the `floweringHotDays` weather field. `retainedMarginCents` (`:2638`) is futures margin, and `get_field_budget` is a caller-authored plan. An agent cannot manage the enterprise bottom line from its observation stream.

- **Exact fix**: add a `flowerEnterprise` observation view sourced from FBE-02 plus the florist capacity counter and cull share, with `enablingTool` hints (`hold_flowers`, `sell_direct`).
- **Positive regression**: after a cut sale, observation revenue/costs/cull/headroom/margin match the ledger.
- **Negative regression**: before any sale, revenue fields are zero and costs reflect posted expenses only.

### FBE-04 — No per-cut cost posting for labour, cutter hire, cooler, packing or cull

**Severity: Medium. Status: open. Class: source-verified.**

Generic mechanics are live (`dailyLaborCycle`, `settleWorkerPay`, `leaseMachineCostCents`, `hold_flowers`, `advanceFlowerQuality`, `processValueAddedBatch`), but none writes a flower-cut cost line. A cut's crew hours, hire, cooler nights and cull loss cannot be attributed to that cut, so the prompt's "waived cooler/packaging cost" guard is untestable.

- **Exact fix**: extend `flower-contract.ts#FlowerCuttingState` with a bounded `cutCosts` map keyed `cropId:yearIndex:cut`, written once in `crop-completion.ts` from the bound work order's hours/machine id and held-lot cooler days; post one balanced ledger line per cost category.
- **Positive regression**: a cut with 4 crew-hours and 3 cooler nights shows those costs exactly once.
- **Negative regression**: an unbound work order posts no labour cost and the cut stays queued with `activate_work_order`.

### FBE-05 — No flower cooler/grading asset in NAV

**Severity: Medium. Status: open. Class: source-verified.**

`infrastructure-assets.ts:134-145 INFRASTRUCTURE_ASSET_KINDS` has no flower cooler or grading-line kind and `infrastructure-service.ts#infrastructureRegistrationCostCents` has no basis for one. `scoring.ts#computeDetailedNav` prices registered infrastructure assets once, so a flower cooler contributes nothing to NAV unless represented among generic `state.structures` (which have a resale basis but no enterprise link).

- **Exact fix**: add a flower cooler/grading kind, a registration cost basis and a service derate; otherwise document that capacity is rented and excluded from NAV.
- **Positive regression**: a registered cooler contributes its condition-scaled basis exactly once to `computeDetailedNav`.
- **Negative regression**: a failed cooler reduces its NAV bucket once and restoration returns it once, with no resale-proceeds double count.
