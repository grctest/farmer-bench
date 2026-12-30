# Verification

Runtime re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree,
using a fixed-seed (`--seed 1`) dispatcher probe with no live model provider.

## Evidence classes

- `runtime-probed`: calls through `createRun({ seed: '1' })` -> `createSession` ->
  `invokeTool('donate' | 'sell_direct' | ...)`; results recorded below.
- `source-verified`: symbols, exports and code paths read in `src/farmbench/**`.
- No `live-provider` evidence was used.

## Probe invocation

- Script: `/tmp/probe-donation-final.ts` (ephemeral probe; not added to the report folder).
- Fixed seed: `1`.
- Catalog: `loadCatalogBundle()`; starting state from `createRun({ seed: '1', catalog })`.
- Food bank: `neighbour-foodbank`.
- Ballot authorization: `actingAs: 'W-owner'` on every successful `donate` call.
- Additional cross-check probe: `sell_direct` on a held corn lot to confirm the shared gate
  and result-code boundary.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Identifier occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/engine/community.ts#deriveDonationTransferId` | yes | yes | yes | 4 |
| `src/farmbench/engine/food-safety.ts#lotConsumptionBlock` | yes | yes | yes | 18 |
| `src/farmbench/engine/state/community-state.ts#FOOD_BANK_DAILY_INTAKE_CAP_UNITS` | yes | yes | yes | 12 |
| `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown` | yes | yes | yes | 10 |

## Additional symbols inspected

- `src/farmbench/engine/community.ts#donationOutletDecision`, `#resetFoodBankIntake`
- `src/farmbench/engine/food-safety.ts#sharedOutletLotBlock`
- `src/farmbench/engine/state/invariants-community.ts#assertFoodBankIntake`
- `src/farmbench/tools/registry/community.ts#donationPreconditions`, `#commitDonation`,
  `#disposeRefusedLotForDonation`, and the `donate` tool (order 87)
- `src/farmbench/tools/tool-codes.ts#TOOL_RESULT_CODES`, `#DOMAIN_REJECTION_CODES`,
  `#isKnownToolCode`
- `src/farmbench/runner/dispatcher.ts` (unregistered-code handling at lines ~1615-1625)

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/community-welfare.md#Community standing` | yes |
| `lat.md/compliance-trade.md#Food safety` | yes |
| `lat.md/environmental-systems.md#Waste handling` | yes |
| `lat.md/scoring.md#NAV and outcomes` | yes |
| `lat.md/invariants.md#Livestock and community` | yes |
| `lat.md/error-model.md#Tool result codes` | yes |

## Runtime result summary

| Check | Observed |
|---|---|
| Held-lot donate | `HARNESS_ERROR` with message `tool donate returned unregistered result code RESIDUE_HOLD_ACTIVE`; no state change |
| Condemned-lot donate | `UNSOUND_LOT` (`enablingTool: sample_lot`); no state change |
| Untraceable-lot donate | `TRACEABILITY_INCOMPLETE`; no state change |
| Held-lot `sell_direct` | `HARNESS_ERROR` with the same unregistered-code message |
| Valid donate + quantity-changed replay | second call `DUPLICATE_DONATION`; state unchanged |
| Daily cap (1,000) | second lot refused `INTAKE_CAPACITY_EXCEEDED`; Night reset restores 1,000 |
| Night-phase donate | `PHASE_NOT_ALLOWED` |
| Score neutrality | `standingCents` and NAV deltas 0 after +8 and +16 standing |
| Cash donate | one `charity`/`cash` posting, NAV -10,000; replay `DUPLICATE_DONATION` |
| No authority / wrong outlet | `NO_AUTHORITY` / `INVALID_COUNTERPARTY` |

## Existing test suite observation

`bun test tests/unit/entity-readiness/workers-food-bank.test.ts` -> **7 pass, 14 fail**.
All failing tests are the acceptance regressions that invoke `donate` without an explicit
`actingAs`; the current handler requires `actingAs === 'W-owner'` (or a supervisor).
See [findings-and-fixes.md](findings-and-fixes.md) finding 2.

## Summary

- Anchors checked: 4 symbols + 6 lat.md sections; 0 missing.
- Runtime probe paths exercised: product donation, cash donation, replay, cap, phase,
  safety gate, score neutrality, invariants, existing suite.
