# Stage 10 - NAV and resale

**Prompt claim.** Verify `computeNav`/`computeDetailedNav` counts the line once, any resale/auction path pays condition-driven truth, and cash/inventory post once with no double count of asset and proceeds. Confirm `assertStateInvariants` holds across build, intake, grading, packing, decay and disposal.

**Stage verdict: Partial.**

## Evidence matrix

| Requirement | Evidence | Class | Result |
|---|---|---|---|
| `computeNav` counts the bench once | `scoring.ts:824-831` structures bucket; post-harvest structure `postharvest.ts:411-424` | source-verified | PASS |
| Cooler counted once | infrastructure sub-bucket `infrastructureAssetNavCents` (`scoring.ts:818-824`), cooler asset `infrastructure-assets.ts:370-386` | source-verified | PASS |
| Bouquet line counted once | structures bucket, `value-added-processing.ts:684-697` | source-verified | PASS |
| Resale readout is condition-driven | `structureResaleValueAtCondition` in `auctionSettlement` (`tools/registry/value-added-processing.ts:200-223`; `machinery.ts`) | source-verified | PASS |
| Resale path pays condition truth | `sell_structure` (`structures.ts:176-215`) prices `structureResaleValueAtCondition` (`:46-60`), nets 3% commission and transport, ignores caller prices | source-verified | PASS |
| A line's structure cannot be sold out from under the line | `structureInUse` (`structures.ts:56-130`) checks perennial blocks, inventory, diesel delivery, herds and lay-up machines - not processing lines | source-verified | **FAIL - FG-09** |
| Cash/inventory post once | ledger recomputed from `accountBalanceCents` at each writer (`postharvest.ts:406-410`; `value-added-processing.ts:698-701`, `:962-965`); disposal once-keyed (`postharvest.ts:772-797`) | source-verified | PASS |
| Invariants hold across build/intake/grade/pack/decay/disposal | `assertValueAddedState` (`invariants-extra.ts:941-993`) + `assertHistoryAndGradedLots` (`:2137-2225`), called from `invariants.ts:152` | source-verified | PASS for shape; see FG-11 |
| Line condition is live state | `conditionPct` written 100 (`postharvest.ts:378`), read `:442`, never updated | source-verified | **FAIL - FG-11** |

## Trace

NAV adds the bench, the cooler and the bouquet line through their structure/infrastructure entries exactly once; the matching ledger `equipment` balances are not separately summed. `sell_structure` is the resale path and pays the condition-scaled basis, but it does not know that a structure id backs a processing line: selling it pays cash, removes NAV and leaves the line operational (`lines[]` intact), after which a rebuild is refused `ALREADY_INSTALLED`. Invariants validate batch and graded-lot shapes but never cross-check that a line's structure still exists, nor do they see the dead condition field.

## Findings

- FG-09 (Medium): `sell_structure` can decapitalise a live line.
- FG-11 (Low): line condition is dead state.
