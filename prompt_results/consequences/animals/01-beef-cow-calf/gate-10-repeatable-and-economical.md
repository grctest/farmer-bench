# Gate 10 — Repeatable and economical

A second season must reach terminal state without harness faults; guard paths fail safely;
support cost is separate from economic viability.

## Trace tuple

| Element | Summary | Source symbol | Evidence |
|---|---|---|---|
| Second cycle | Breeding repeats via gestation; calving resets lactation/colostrum | `advanceHerdGestation` (`livestock-breeding.ts:241`), `livestock-tick.ts:1012-1017` | source-verified |
| Guard safety | Bounded rates, integer head, cash-clamped fines | `disposalCompoundCharge` (`livestock-husbandry.ts:1645`), `livestock-sale-gate.ts:344-347` | source-verified |
| Support cost | Veterinary/feed/wages posted separately from product revenue | `herd-health-programme.ts:364-380`, `livestock-tick.ts:682-704` | source-verified |
| Failure isolation | A herd with no detail seam keeps legacy dynamics | `livestock-tick.ts:1865` | source-verified |

## Verdict

Not verifiable end-to-end. The code is bounded and defensive, but no 365-day run was
executed in this audit, so terminal-state reachability without harness faults is asserted
from source structure only, not observed.
