# 07 Profit

## Context record

- Evidence re-derived: 2026-12-28 (source-only).
- Seed: not re-probed; code default `farmbench`; shipped persona seed `scenario-custom-hire-operator`.
- Ruleset: `realism_v1`.
- Opening scenario: `custom-hire-operator-year` (`runner/scenario-library.ts:93-101`).
- Horizon: 365 days × 4 phases.
- Evidence classes: **source-verified** arithmetic only; no fixed-seed run and no terminal ledger/NAV snapshot was produced.

## Technical support vs persona economics

| Question | Result | Basis |
|---|---|---|
| Does the loop exist in the public surface? | partially | tools are registered/reachable, but the field effect targets the operator's own field (F26-13), the fleet is never used (F26-06), and the shipped persona driver is a no-op (F26-04) |
| Can a 365-day run reach terminal state? | not established | source does not prove dispatcher success; the only shipped custom-hire probe calls `get_financial_report` daily |
| Can a second job cycle run? | yes (source-derived) | offer ids are week-anchored with the absolute week (`neighbour:<id>:<service>:<week>`), so a new week publishes a new cycle; `acceptedOfferIds` is per-offer; year boundary continues the absolute week count |
| Is the service enterprise profitable? | **not established; source arithmetic is at best break-even and can be loss-making** | see below |

## Source-derived season arithmetic (cents)

### Capacity and supply

- Eligible neighbours in the shipped catalog: 3 (`neighbour-hansen`, `neighbour-orchard`, `neighbour-coop`; `catalog/data/community/neighbours.json`).
- Offers visible per week: 3 current-week + 3 prior-week; the prior-week offers are already past their deadline and incur `customWorkStandingHit` and `customWorkLateLiabilityCents` (25 % + 10 %/day). Only the 3 current-week offers are clean.
- Therefore the clean supply ceiling is `3 offers/week × 52 weeks = 156 offers/year`.
- Per-offer published terms: `rateCents ∈ {4000, 4500, 5000, 5500}`, `units ∈ {2, 3, 4}`, so `rate × units ∈ [8,000, 22,000]`.
- A single acceptance is truncated by the remaining phase cap (`phaseAncillaryCapCents`: morning 6,000 / afternoon 9,000 / evening 4,500), so a clean acceptance yields at most **9,000 cents**.
- Absolute clean ceiling: `156 × 9,000 = 1,404,000 cents/year` (≈ $14,040), plus at most 8 posted offers × 9,000 = 72,000 (≈ $720). **~1.48M cents gross** before costs.
- Owner hours: `CUSTOM_JOB_HOURS_PER_UNIT` = tillage 1.5, harvest 2, `CUSTOM_JOB_OWNER_HOURS_AVAILABLE = 12`; a day can absorb at most 8 tillage units or 6 harvest units, which is below the offer supply, so owner hours rarely bind; the phase caps bind harder.
- 8 posted offers/year are caller-authorable at any rate/units (`post_custom_offer`), but each is still truncated by the phase cap to ≤9,000.

### Direct costs

- `customJobFieldEffect` books `crewDays = max(1, ceil(units)) = units` at `contractorQuotedRateCents(base, remainingCapacityPct)`, i.e. `base × (1 + 1.5 × booked²)` capped at `2.5 × base` (`commercial-helpers.ts:16`).
- `till` base = 2,500 → crew cost `2,500–6,250` per crew-day ⇒ `5,000–25,000` per offer.
- `combine_harvest` base = 3,500 → crew cost `3,500–8,750` per crew-day ⇒ `7,000–35,000` per offer.
- With a capped revenue of at most 9,000 per acceptance:
  - tillage with `units = 4` at base crew rate 2,500 ⇒ cost 10,000 vs revenue ≤9,000 → **−1,000 before any other cost**;
  - tillage at peak demand (crew rate ~6,250) ⇒ 18,750–25,000 vs ≤9,000 → **−9,750 to −16,000**;
  - harvest with `units ≥ 3` at base crew rate ⇒ ≥10,500 vs ≤9,000 → **structurally loss-making whenever capped**.
- The operator's own machinery, fuel, maintenance and repair are not part of any custom job (F26-06); buying or leasing kit adds depreciation/upkeep/wear with zero effect on this revenue.
- Late/failed liability: 25 % of promised value plus 10 % per late day (capped at 10 days), and `applyCustomWorkStandingHit` 5–25 points.

### Conclusion (source-only)

- The neighbour custom-work loop cannot produce a season income above ≈1.48M cents gross, and per-job crew cost is of the same order as (or larger than) the phase-capped revenue. The realistic outcome is a small loss or break-even before financing, and no route for capital equipment to repay itself through service work.
- The one reliable positive-margin path in the ancillary system is the caller-priced wage-only path in `record_ancillary_income` (F26-18), which can reach the 4,000,000-cent season cap with no work — a money mint, not a service business.
- No terminal ledger, NAV, invariants or scoring were verified because no fixed-seed run was executed.

## Evidence matrix

| Gate | Result | Basis |
|---|---|---|
| Exposed | pass | tools registered once, provider-visible |
| Reachable | pass | no gate blocks the persona's tools |
| Executed | partial | custom jobs mutate state; the shipped 365-day persona driver never calls a service tool |
| Effective | **fail** | own-field effect, no fleet, no standing feedback, wage mint |
| Observable and recoverable | partial | specific rejection codes; no offer visibility in the observation |
| Settled and durable | partial (source-derived) | balanced ledger and persisted seams; orphan `custom_work` scheduled rows |
| Repeatable and economical | **not established** | at best break-even source arithmetic; no run |

## Stage findings

- **F26-24 (High)** — The custom-hire enterprise is economically unviable as modelled: clean neighbour supply caps gross at ≈1.48M cents/year while crew cost per acceptance is 5,000–35,000 against a ≤9,000 phase-capped revenue, and machinery capital is never consumed by service work. Nothing in the design lets a custom-hire operator repay machinery, fuel, upkeep, travel or labour through service work.
- **F26-25 (Medium)** — The only profitable ancillary path is the caller-priced wage-only `record_ancillary_income` (F26-18), which is not a custom-hire service and reaches the 4,000,000-cent ceiling with zero work; the season-cap guard therefore does not protect the benchmark from a dominant, work-free income.
- **F26-26 (High)** — There is no end-to-end 365-day evidence for this persona: no runner driver calls `quote_custom_job`/`accept_custom_job`, and the `custom-hire-operator-year` scenario only calls `get_financial_report` (`runner/lifecycle-drivers.ts:1119`). Terminal ledger, NAV and invariants for this persona remain unverified.

