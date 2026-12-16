# Findings and fixes - forward-floor farmer

Ranked by severity; all evidence source-verified in this checkout. No runtime
probe was possible (Bun is not installed in this environment).

| Id | Severity | Finding | Fix |
|---|---|---|---|
| F1 | Low | `SignForwardContractInput.basePriceCentsPerUnit` (`src/farmbench/engine/marketing-contracts.ts`) is required and validated but never used for pricing, and it is not echoed in `ignoredArgs`. Through the `sign_marketing_contract` tool it is harmless because `src/farmbench/tools/registry/markets.ts:590` passes the catalog base price, but a direct engine caller could believe its price was applied. | Rename it to a clearly non-authoritative field (e.g. `quoteReferenceCentsPerUnit`) or add `'basePriceCentsPerUnit'` to `ignoredArgs` whenever it differs from the engine quote. Document in `lat.md/marketing-channels.md#Forward contracts and collections`. |
| F2 | Low | `buyerDefaultKey` markers accumulate in `programsState.applications` and are never pruned; the same array also holds program, acreage and payment markers, and no invariant bounds it. Long seasons with many deferred-pay contracts grow persisted state without limit. | On settlement, delete the marker once `receivableCents` is 0 (or archive it in a bounded list), and add a bound check for `programsState.applications` in `src/farmbench/engine/state/invariants-*.ts`. |
| F3 | Info | A contract due from a blacklisted buyer is skipped with no shortfall penalty (`marketing-contracts.ts:1096`), so the seller's exposure is only the blocked contract sitting overdue. This is deliberate (the buyer caused the block) but not stated in the docs. | Add one sentence to `lat.md/marketing-channels.md#Forward contracts and collections`: delivery is suspended, not penalised, while the buyer is blocked. |

## What held

- Floors clamp to +/-10% of the engine forward offer and basis to +/-50c, with
  the discarded keys echoed in `ignoredArgs`.
- Stored contract terms are the clamped values; delivery pays
  `max(bounded floor, spot)` (or bounded basis) times persisted standing.
- A buyer default books a permanent 50% receivable haircut (0% recovery),
  docks 25 standing points and blacklists the buyer; re-signing is refused and
  the state survives phase boundaries.
- Shortfall on a normal delivery is priced at spot + 15c/unit, so walking away
  is not free.
