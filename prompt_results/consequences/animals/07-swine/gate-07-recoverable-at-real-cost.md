# Gate 7 — Recoverable at real cost

Verdict: **Partial** (chore recovery unreachable for swine).

| Trace field | Value |
|---|---|
| Paid actions | ration correction, water/feed repair, vet treatment, pen cleanup (`applyPenRemediation` 3500c), cull/depopulate, disposal. |
| Chore recovery | `mortality_pickup` 1200c/7d is advertised `species:'any'` (SPECIES_CHORES:234-240) but unreachable for swine (species-husbandry.ts:288-289). **source-verified** |
| Once-only guard | chores once per phase (:296-303) where reachable. |
| Bounded gain | condition drift repairs at +0.02/day when fed/watered and healthy (:179-181); pen remediation per `lat.md/livestock-systems.md:83`. |
| Residual damage | mortality debt carried; disease history retained. |
| Evidence class | **source-verified** for the unreachable chore; **committed-artifact** for pen remediation. |
