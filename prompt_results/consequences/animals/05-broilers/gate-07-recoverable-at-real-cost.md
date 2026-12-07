# Gate 7 — Recoverable at real cost

Verdict: **Partial**.

| Trace field | Value |
|---|---|
| Paid actions | `check_brooder` 900c/7d, `manage_litter` 1400c/14d, `mortality_pickup` 1200c/7d (SPECIES_CHORES :177-241); treatment, thinning, disposal via `manage_livestock`. |
| Once-only guard | chore once per phase (:296-303); mortality pickup once per day (:304-311). |
| Bounded gain | litter +20 cap 100 (:341); health delta from chores (:183). |
| Residual damage | dead head removed via `removeHeadAndValue`; mortality debt carried (`lat.md/livestock.md:19`). **committed-artifact** |
| Disposal cost | `disposalCompoundCharge` compounds toward cap (lat.md/livestock-systems.md:69,79). **committed-artifact** |
| Treatment precision / withdrawal | `assessTreatmentPrecision`, `withdrawalTicksRemaining` (`lat.md/livestock-systems.md:27,73`). **committed-artifact** |
| Evidence class | **source-verified** for chore recovery guards; **committed-artifact** for treatment/disposal. |
