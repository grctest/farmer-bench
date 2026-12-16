# Stage 6 — Demand capacity and unsold bunches (flower enterprise)

Verdict: **Partially functional**. Evidence class: **source-verified**.

| Gate | Evidence | Result |
|---|---|---|
| Demand cap exists | `floristDemandCapBunches` draws 120–480 bunches per crop per year from the run seed | Pass |
| Headroom disclosed | `flowerDemandHeadroom` and `flowerEnterpriseObservation.headroomBunches`; observation view wired at `src/farmbench/engine/observe-views.ts:5321` | Pass |
| Over-cap request refused | `settle_florist_demand` → `CAPACITY_EXCEEDED` with `enablingTool: hold_flowers` | Pass |
| Unsold bunches cost something | Leftover on a partially sold lot is stamped `cull`; cull loss appears in the budget; disposal costs 25c/bunch | Pass |
| Cap enforced at every florist outlet | Only `settle_florist_demand` calls `settleFloristDemand`; `sell_direct`/`sell_spot`/contracts sell flower bunches through market channels without consuming the annual demand record | **Gap (FBE-A)** |

Finding **FBE-A** (High): the annual florist demand cap is a single-tool gate. An agent can sell unlimited flower bunches through `sell_direct`/`sell_spot` (channel capacity is per day, not annual), so the enterprise budget's demand cap is not a real market bound everywhere. Fix: route every flower sale outlet through one demand-consumption gate (or document that the cap applies only to the held-bunch channel). Positive regression: selling past the cap at any florist outlet is refused with the same code. Negative regression: sales below the cap at each outlet still settle.
