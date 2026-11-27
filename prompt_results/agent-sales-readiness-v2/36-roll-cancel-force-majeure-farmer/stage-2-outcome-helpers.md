# Stage 2 — Outcome helpers

**Status: all three helpers are live.**

- `contractRollOutcome` (`src/farmbench/engine/marketing-contracts.ts:1397-1446`) is called by `roll_forward_contract` at `tools/registry/advanced-systems.ts:1044-1051`; it returns `feeCents`, `priceDeltaCents`, `netCents`, `publishedFeeCentsPerUnit` and `ignoredFeeOverride`.
- `contractCancelOutcome` (`marketing-contracts.ts:1463-1516`) is called by `cancel_forward_contract` at `advanced-systems.ts:1183-1191`; it returns `buybackCents`, `feeCents`, `netCents`, `publishedFeeCents`, `ignoredFeeOverride`.
- `forceMajeureClaimStatus` (`marketing-contracts.ts:1530-1555`) is called by `claim_force_majeure` at `advanced-systems.ts:1328-1332`, by the filing writer at `marketing-contracts.ts:257-264`, and by a read tool at `tools/registry/quotes.ts:667`.

None of the three is advisory-only. Live-caller chain: three `OrderedToolDefinition` entries (`advanced-systems.ts:997,1144,1289`) → helpers (`marketing-contracts.ts:1397,1463,1530`) → ledger/status mutations. Source-verified, not runtime-probed.

**No finding for helper wiring.** The remaining questions are whether their numbers reach cash (stages 3–6) and whether the evidence gate cannot be forged (stage 6).
