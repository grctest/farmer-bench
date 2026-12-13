# Stage 12 - Economics, profit, invariants and repeatability

Stage verdict: **Not verifiable** economically; **Partially functional** technically.

No fixed-seed 365-day season was run. Technical support and economic viability are reported separately.

## Technical support

| Seam | Invariant |
|---|---|
| Specialty / duties | [[src/farmbench/engine/state/invariants-extra.ts#assertStandingDutiesState]] (1616-1672) - caps, unique ids, known specialties; completions not validated (Low). |
| Worker | [[src/farmbench/engine/state/invariants-foundation.ts]] bounds worker fields and the parasite programme values (217-230). |
| Herd | [[src/farmbench/engine/state/invariants-livestock.ts#assertLivestock]]. |
| Hub | [[src/farmbench/engine/state/invariants.ts#assertStateInvariants]] on Night close and snapshot reads. |
| Ledger / NAV | [[src/farmbench/engine/ledger.ts#postLedgerEntry]]; wages payable and livestock enter NAV (scoring.ts:1571-1604, 1948-1960). |
| Durability | Specialty, skill, treatments, FEC stamps and resistance persist across the year boundary (absolute ordinals). |

## Source-derived economics (not a run)

- The stockperson's wage is the underlying role band (no premium). The Night duty round books
  wages for the hours while skipping the care-task supplies, so a daily `vet` duty is ~11,000 c/day
  cheaper than a manual round at a 2,000 c/hr wage - an exploit, not a measured profit.
- A drench costs 1,500 c and a treatment withdrawal but leaves `fecEpg` unchanged, so the herd keeps
  the diagnostic burden and pays the drench again.
- No reference/scripted profit was used; stockperson profitability is neither confirmed nor refuted.

## Repeatability

The seams persist for a second season by construction. Source-verified, not run.
