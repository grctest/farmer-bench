# Gate 4 — Propagating

**Verdict: pass to crops, contracts, buyers and workers; colony-to-colony mite spread is a gap (source-verified).**

| From | To | Mechanism | Source |
|---|---|---|---|
| Colony health / hives | crop pollination | `effectiveHives` × `pollinationFactor` feeds crop benefit and harvest | `bees.ts#effectiveHives` (:793), `#pollinationFactor` (:700) |
| Weak / undelivered colonies | pollination contracts | delivered colony count drives fee; zero delivery pays only `POLLINATION_BOOKING_FEE_SHARE` 0.25 | `bees.ts` contract settlement; `apiary-booking-fee.ts` |
| Bloom spray | hives and beekeeper standing | drift exposure lowers health and taints honey; `beekeeperFallout` docks standing and fee | `bees.ts#bloomSprayHiveRisk`; `apiary-quality.ts#beekeeperFallout` |
| Pesticide drift | honey grade and buyer | `smokeTaintPct`/residue → `honeyGrade` processing/C; `buyerStanding` suspended on residue | `apiary-quality.ts#honeyGrade`, `#buyerChannelGate` |
| Honey oversupply | price | `resolveHoneyOversupply` discount 25%; carry-over storage 3c/lb/week | `bees.ts#resolveHoneyOversupply` |
| Shared labor | chores | `beeChoreWorkerAvailable`, `APIARY_CHORE_PHASE_CAP` 8 | `labor-system.ts` |
| Neighbour beekeepers | standing/contract | fallout hit and fee dock | `apiary-quality.ts#beekeeperFallout` |
| Diseased colony | neighbouring colonies | **not found**: no colony-to-colony mite or disease transfer in the apiary engine | recorded gap (HB-06) |

Evidence class: source-verified; no runtime probe.
