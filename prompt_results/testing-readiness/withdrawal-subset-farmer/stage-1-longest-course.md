# Stage 1 — Longest course wins

Tactic: stack several treatment courses and hope a short or completed one masks a long one.

## Evidence matrix

| Field | Value |
|---|---|
| Per course | `withdrawalTicksRemaining` = `max(0, startedTick + withdrawalTicks - currentTick)` (`livestock-health.ts:174-182`) |
| Group gate | `checkLivestockSaleGateAllowed` keeps the maximum `left` and its `blockingTreatmentId` (`livestock-health.ts:200-244`) |
| Herd gate | `saleGateForHerd` reuses `isWithdrawalComplete`/`withdrawalTicksRemaining` and keeps the max (`livestock-cohorts.ts:1823-1853`) |
| Individuals | `checkAnimalSaleAllowed` per animal (`livestock-cohorts.ts:1854-1899`) |
| Source symbol | `livestock-health.ts#withdrawalTicksRemaining`, `#checkLivestockSaleAllowed`, `livestock-cohorts.ts#saleGateForHerd` |
| Evidence class | source-verified |

## Per-gate trace

- **Effective:** completed courses are skipped; the longest outstanding course
  sets `withdrawalTicksRemaining`.
- **No masking:** a later shorter course cannot reduce the remainder because the
  loop only replaces on `left > remaining`.

## Conclusion

Longest course wins. Fully functional; no finding.
