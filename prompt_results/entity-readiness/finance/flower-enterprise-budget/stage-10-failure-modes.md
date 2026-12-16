# Stage 10 — Failure modes and recovery (flower enterprise)

Verdict: **Fully functional** for the guards that exist; **Partially functional** for demand. Evidence class: **source-verified**.

| Forced guard | Behavior | Result |
|---|---|---|
| Caller price | Ignored/echoed (`priceCents`, `price`, channel aliases) | Pass |
| Wrong-crop bushel revenue | Mass path refuses with `FLOWER_BUNCH_ONLY_CODE`; bushel-only elevator/futures/insurance paths reject flower lots | Pass |
| Labour with no hours | Cut-labour gate requires a posting per crop-year-cut key | Pass |
| Waived cooler cost | `COOLING_REQUIRED` / `COOLER_FULL` gates holding; the budget still reallocates the whole pool (FBE-C) | Partial |
| Cull sold as grade a | Cull channel only; florist refuses cull | Pass |
| Demand exceeded | Refused only on `settle_florist_demand` (FBE-A) | Partial |
| Double sale | Settlement key dedupe; inventory decremented in the same state | Pass |
| Lien-blocked sale | Shared lien guard | Pass |
| Stale asset in NAV | Infrastructure asset inventory is validated; auction/sale paths clear assets | Pass |

Findings repeated: FBE-A (demand), FBE-C (cooler). Rejections observed are specific and non-destructive.
