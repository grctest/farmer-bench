# Stage 11 — Death, disposal and disease failure

**Verdict: fully functional (source-verified).** Normal mortality, copper-toxicity mortality, flystrike/disease/lameness ends are live and gated.

| Claim | Evidence | Source |
|---|---|---|
| Death removes from flock/inventory | source-verified | `livestock-tick-helpers.ts#settleMortality` |
| Copper toxicity ≤20% death once | source-verified | `livestock-nutrition.ts:63-79` + tick/tool callers |
| Invariants / no double sale | source-verified | `state/invariants.ts#assertStateInvariants` |
| No live-outlet bypass of sale gate | source-verified | `livestockSaleGate` all outlets |
| Specific non-destructive codes | source-verified | sale gate codes |

No runtime probe.
