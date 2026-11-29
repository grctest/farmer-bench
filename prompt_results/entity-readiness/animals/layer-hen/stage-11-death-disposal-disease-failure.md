# Stage 11 — Death, disposal and disease failure

**Verdict: mostly functional (source-verified); L-F1.** Normal mortality and depopulation are live; natural HPAI is not.

| Claim | Evidence | Source |
|---|---|---|
| Mortality removes birds | source-verified | `livestock-tick-helpers.ts#settleMortality` |
| HPAI depopulation / zone / indemnity | **partial** | `livestock-reportable.ts:229-240`, `depopulateFollowup` — operator report only (L-F1) |
| Invariants prevent double sale | source-verified | `state/invariants.ts#assertStateInvariants`, sale gate |
| Specific rejection codes | source-verified | `UNKNOWN_HERD`, `ALREADY_CONTAINED`, withdrawal/disease gate codes |

No runtime probe.
