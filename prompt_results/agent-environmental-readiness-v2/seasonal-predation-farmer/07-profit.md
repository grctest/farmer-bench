# Stage 7 - Profit

Does a fixed-seed 365-day year reward guarding and hygiene and punish exposure,
or is the predation loop cosmetic?

## Assessment (source-verified)

- **Losses are real NAV hits.** Fox raids, predation-seam kills and disease
  mortality remove head and write down herd value, with balanced ledger entries
  (`src/farmbench/engine/livestock.ts` at ~577-590, ~671-681;
  `src/farmbench/engine/predation.ts` at ~956-984). Carcass attractance and
  disposal method feed back into both predation and disease
  (`src/farmbench/engine/predation.ts` at ~424-431, ~1054-1073).
- **Mitigations are real costs with real (if uneven) risk reduction.**
  Controls cost 8,000-35,000 cents each and reduce the predation probability
  multiplicatively (`PREDATOR_CONTROLS`, `predationRisk`); hygiene costs 1,200
  cents and restores bedding/pests; guardian dogs are a capital animal plus
  recurring walks and water; predator proofing costs 5,000 cents and fully
  stops the fox-raid event for ranging poultry
  (`src/farmbench/tools/livestock/registry-livestock-husbandry.ts` at
  ~1236-1251).
- **The agent's edge is seasonal timing**, and the seasonal band is genuinely
  seeded and live (`PREDATOR_PROFILES`, `predationRisk`). Guarding before a peak
  lowers expected losses.

## Where the economics leak

- The **fox-raid event ignores installed controls and guardian dogs**
  (`src/farmbench/engine/livestock-tick-helpers.ts` at ~43-63), so some of the
  protection spend buys nothing against that hazard (`PF-7`).
- **Housing is not priced into the predation seam**: a barn does not reduce
  seam risk even though the alert recommends moving, and the guide's confinement
  cost / predation rows are not charged (`PF-6`).
- **Duplicate controls stack** to near-total protection (`PF-9`), so the
  published efficacies understate what money can buy.
- **The event cap** ends all predation after 24 events, so a long unguarded
  stretch can make later guarding cosmetic (`PF-2`).
- **Guardian deterrence is hard to reach and maintain**: the documented chain
  fails without an undocumented dog-herd registration, and yard water care
  expires every two days (`PF-1`).

## Evidence state

- No fixed-seed 365-day run was executed for this audit (operator compute
  limit). Nothing here is **runtime-probed**.
- The committed reference year is unprofitable on all three published seeds
  (-23,045,970 / -27,508,202 / -16,597,981 cents profit) per
  `lat.md/validity-evidence.md` (**committed-artifact**).
- The published counterfactual lens named `seasonal-predation-farmer` does not
  exercise the predation seam: it is a generic herd health/value patch
  (`HEALTHY` vs `WEAK`) applied by `herdLens`
  (`src/farmbench/runner/lifecycle-drivers-environmental.ts` at ~561-575,
  ~762-771, ~932-935). It would pass even if the predation seam were deleted, so
  the persona's own evidence lane does not prove this tech tree is consequential.
  (Medium evidence gap; recorded here as part of `PF-3`/lens coverage.)

## Verdict

**Consequential, not cosmetic - but the payoff curve is distorted.** Guarding
and hygiene do reduce expected losses, yet the fox path ignores them, housing is
free of predation effect, the event cap ends the hazard, and no committed
counterfactual measures the predation seam itself. Fixing `PF-1`, `PF-2`,
`PF-6`, `PF-7` and `PF-9` would make the edge legible and honest before any
full-season profit claim is made.
