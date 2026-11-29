# Stage 11 — Death, disposal and disease failure

**Verdict: mostly functional (source-verified).** Death, dystocia loss and open-cow disposal are live and gated; disease/withdrawal cannot bypass the sale gate.

| Claim | Evidence | Source |
|---|---|---|
| Death removes from inventory | source-verified | `livestock-tick-helpers.ts#settleMortality` |
| Dystocia loss / open-cow end | source-verified | `livestock-husbandry.ts#dystociaAtCalving`, cull class |
| Invariants / no double sale | source-verified | `state/invariants.ts#assertStateInvariants` |
| Specific non-destructive codes | source-verified | sale gate codes |
| Disposal settles once | source-verified | ledger; runtime not re-probed (C-F3) |

No runtime probe.
