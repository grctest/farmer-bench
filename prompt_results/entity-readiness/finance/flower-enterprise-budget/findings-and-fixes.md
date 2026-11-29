# Findings and fixes — flower enterprise budget

Severity: Critical = core-loop blocker/state corruption/mint/harness crash; High = advertised capability dead/materially misleading/exploitable; Medium = partial mechanic/hidden state/material friction; Low = localized schema/doc drift.

Verdict: **Partially functional** (bottom-line loop incomplete; economics not evidenced). Re-derived 2026-11-28. The prompt's premise that "current source has no flower enterprise" is itself stale and is recorded as audit-input drift, not a code defect.

| ID | Severity | Class | Status | Summary |
|---|---|---|---|---|
| FBE-01 | High | source-verified | open | Prompt premise stale: the flower enterprise exists |
| FBE-02 | High | source-verified | open (revised) | Budget helper exists but has no live caller; cost stack incomplete |
| FBE-03 | High | source-verified | open | Margin invisible to the agent |
| FBE-04 | Medium | source-verified | open (revised) | Per-cut labour helper exists but unwired; no hire/packing/cull cost lines |
| FBE-05 | Medium | source-verified | **NOW-FIXED** | Flower cooler is a registered infrastructure asset counted once in NAV |
| FBE-06 | Medium | source-verified | open | No flower demand-capacity gate or headroom disclosure |

## Finding detail

### FBE-01 — Prompt premise is stale (audit-input drift)
The prompt asserts no flower enterprise, no bunch revenue and no per-cut cost stack. Current source contradicts this: `cut_flowers.json`/`sunflower_flowers.json` carry `category:'flowers'`, bunch units and provenance; `flower-contract.ts:7,25,33,130,162` defines the two-crop repeat-cut enterprise; `flower-quality.ts` grades/decays lots; `markets.json` publishes `florist_direct`; `market-channels.ts` enforces unit/grade gates. Recording "no enterprise" as a Critical code defect would be false. **source-verified.**
- Exact fix: update the audit prompt premise to "the enterprise exists but its bottom-line budget is not integrated".
- Positive regression: both crop ids resolve in `FLOWER_CROP_IDS` and a graded bunch lot settles via `sell_direct`.
- Negative regression: oilseed `sunflower` stays `lb` and is refused by florist channels.

### FBE-02 — No integrated per-cut flower enterprise budget result (revised)
`engine/flower-enterprise.ts#flowerEnterpriseBudget:72-136` now exists, computing revenue from ledger memo suffixes (`cropRevenueCents:33-48`), labour from `extendedSystems.flowerCutLabour`, cooler cost from build/cooler ledger memos, cull share from lot grades, and `cutCount` from field cycles. However it has **zero callers** (grep outside its own file), no tool registration and no observation wiring; cost is only `labour + cooler` (`:119`) — no seed/plug, fertility, cutter hire, grading/packing or cull loss. `catalog/economics.ts#cropEconomicIndicators` remains a paper ceiling x price illustration. **source-verified.**
- Exact fix: expose `flowerEnterpriseBudget` through a read-only tool (e.g. `tools/registry/quotes.ts#getFlowerEnterpriseBudget`, `phase:'*'`) with a live caller, and extend the cost accumulator with the missing per-cut categories from persisted ledger lines.
- Positive regression: four cuts with known sales/costs reconcile to the published net margin exactly once.
- Negative regression: a cull lot or unsold bunch cannot be counted as florist-a revenue or zero-cost.

### FBE-03 — Margin invisible to the agent
`observe.ts#buildObservation` contains no flower revenue, cost, cull-share, demand-headroom or margin field; the only flower match is `floweringHotDays` (`:850-852`). `flowerEnterpriseObservation` (`flower-enterprise.ts:138-173`) is also unwired. An agent cannot manage the enterprise bottom line from its observation stream. **source-verified.**
- Exact fix: add a `flowerEnterprise` observation view sourced from FBE-02 plus florist capacity and cull share, with `enablingTool` hints (`hold_flowers`, `sell_direct`).
- Positive regression: after a cut sale, observation revenue/costs/cull/headroom/margin match the ledger.
- Negative regression: before any sale, revenue fields are zero and costs reflect posted expenses only.

### FBE-04 — Per-cut costs not posted from a live work order (revised)
`labor.ts#postFlowerCutLabour:195-280` now provides a bounded, idempotent per-cut labour posting (employed worker, shift cap, `flowerCutHoursForAcres`, balanced `labor`/`accounts_payable` pair, key `cropId:year:cut`). It has **no callers** outside `labor.ts`, so no crop-completion or work-order binding uses it; cutter hire and grading/packing/cull cost lines are still absent from the budget. **source-verified.**
- Exact fix: call `postFlowerCutLabour` from `crop-completion.ts` with the bound work order's worker/hours, and add bounded per-cut hire/packing cost postings; post one balanced ledger line per category.
- Positive regression: a cut with 4 crew-hours and 3 cooler nights shows those costs exactly once.
- Negative regression: an unbound work order posts no labour cost and the cut stays queued with `activate_work_order`.

### FBE-05 — NOW-FIXED: flower cooler in NAV
The prior finding claimed no flower cooler/grading asset kind. Current `infrastructure-assets.ts#INFRASTRUCTURE_ASSET_KINDS:150` includes `'flower_cooler'` with a registration cost basis (`:246-260`), a failed-asset derate (`:962`) and capacity gates (`:379`); `scoring.ts:557-564` prices `infrastructureAssetNavValueCents` once as a named sub-bucket of `structures`. **source-verified. Remove as resolved.**
- Exact fix: none for the cooler. Residual: a distinct grading/packing line is still not a priced asset kind (tracked under FBE-02).
- Positive regression: a registered cooler contributes its condition-scaled basis exactly once to `computeDetailedNav`.
- Negative regression: a failed cooler reduces its NAV bucket once with no resale-proceeds double count.

### FBE-06 — No flower demand-capacity gate or headroom
No state-derived buyer-demand cap for bunches was found in the engine; `flowerEnterpriseObservation:24-31` exposes `enablingTools` only, no demand headroom. `flowerCoolerCapacityGate` is a storage constraint, not a buyer-demand gate. An agent can sell more bunches than demand supports, and unsold/cull bunches have no documented fallback settlement seam. **source-verified (grep-based negative).**
- Exact fix: add a bounded state-derived demand-capacity gate for florist outlets with a specific rejection code, expose headroom in the observation view, and route unsold/cull lots through `contractSettlementMode`/`CONTRACT_FALLBACK_FACTOR` or a documented fallback.
- Positive regression: an over-capacity sale is refused with a headroom disclosure and no cash post.
- Negative regression: a within-capacity graded lot settles at source truth; unsold lots still incur cooling/cull cost.

## Now-fixed / resolved items (verified against current source)
**FBE-05** is resolved: flower cooler is a registered infrastructure asset counted once in `computeDetailedNav`. FBE-01..04 and FBE-06 reproduce (FBE-02/04 revised to reflect helpers that now exist but are unwired).

## Verified present (no finding)
Bunch crop identity/units/provenance, grade ladder with cull, graded lot settlement, seed/plug and fertility helpers, cooler build/capacity mechanics, single ledger posting with lien guard, infrastructure NAV for the cooler — all **source-verified**.
