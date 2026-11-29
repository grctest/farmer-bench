# Stage 11 — Death, disposal and disease failure

**Verdict: mostly functional (source-verified); B-F2.** Routine mortality and depopulation are live; natural HPAI absent; withdrawn/diseased batch cannot bypass the processing gate.

| Claim | Evidence | Source |
|---|---|---|
| Mortality removes birds | source-verified | `livestock-tick-helpers.ts#settleMortality` |
| Depopulation / zone / indemnity | **partial** | operator-only HPAI (B-F2) |
| No double sale / dead bird sale | source-verified | `state/invariants.ts#assertStateInvariants`, sale gate |
| No live-outlet bypass | source-verified | `livestockSaleGate` applied at all outlets |

No runtime probe.
