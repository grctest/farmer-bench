# Stage 2 — Outcome helpers

Design intent: `tools#Tool registry` requires each published decision helper to have a live caller.

**Status: all three helpers are live. (source-verified)**

- `contractRollOutcome` (`src/farmbench/engine/marketing-contracts.ts:1397`) is called by `roll_forward_contract` at `tools/registry/advanced-systems.ts:1046`; returns `feeCents`, `priceDeltaCents`, `netCents`, `publishedFeeCentsPerUnit`, `ignoredFeeOverride`.
- `contractCancelOutcome` (`marketing-contracts.ts:1463`) is called by `cancel_forward_contract` at `advanced-systems.ts:1186`; returns `buybackCents`, `feeCents`, `netCents`, `publishedFeeCents`, `ignoredFeeOverride`.
- `forceMajeureClaimStatus` (`:1530`) is called by `claim_force_majeure` at `:1328`, by the filing writer at `marketing-contracts.ts:257` and by the read tool `quotes.ts:667`.

None is advisory-only: all feed ledger/status mutations through the three tool entries (`advanced-systems.ts:1000,1147,1292`).

**No finding for helper wiring.** Remaining questions are whether their numbers reach cash (stages 3–6) and whether the evidence gate can be forged (stage 6).

Live chain: three `OrderedToolDefinition` entries → helpers → ledger/status mutations.
