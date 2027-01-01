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

---

# Post-implementation verification (2026-12-30)

Re-run after implementing findings 1–3 and repairing the food-bank acceptance suite.

## Commands run and results

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/workers-food-bank.test.ts` | **23 pass / 0 fail**, 86 `expect()` calls |
| `bunx biome check tests/unit/entity-readiness/workers-food-bank.test.ts` | exit 0; 0 errors (7 pre-existing non-null assertion warnings) |
| `bunx biome check src/farmbench/tools/tool-codes.ts src/farmbench/tools/registry/community.ts` | exit 0; 0 errors (2 pre-existing shadow warnings) |
| `bun /tmp/probe-donation-final.ts` (seed `1`, dispatcher) | all controls as expected; see probe output below |
| Scoped `tsc --noEmit` on the touched source/test files | timed out after 180s (full module graph); environment-limited, no type-affecting API change |

## Seed-1 dispatcher probe output

```
heldDonate:        rejected RESIDUE_HOLD_ACTIVE enablingTool=get_food_safety_status
heldSellDirect:    rejected RESIDUE_HOLD_ACTIVE enablingTool=get_food_safety_status
condemnedDonate:   rejected UNSOUND_LOT enablingTool=dispose_refused_lot
untraceableDonate: rejected TRACEABILITY_INCOMPLETE enablingTool=record_chain_audit
validDonate:       ok OK transferId=donation-0-1-neighbour-foodbank-L-DON-SOUND standingGain=8 inventory=1998 navDelta=0 forcedNavDelta=0 standingCents=0
replayChangedQty:  rejected DUPLICATE_DONATION inventoryUnchanged=1998
dailyCap:          first ok remaining=0; second rejected INTAKE_CAPACITY_EXCEEDED; night reset remaining=1000 receipts=1
scoreNeutrality:   day1 OK +8 standingCentsDelta=0 navDelta=0; day2 OK +8 standingCentsDelta=0 navDelta=0 donationStandingPoints=16
cashDonation:      ok OK standingGain=2 intakeUnits=100 cashDelta=-10000 navDelta=-10000 postings=1 [charity debit 10000, cash credit 10000]; replay DUPLICATE_DONATION
nightDonate:       rejected PHASE_NOT_ALLOWED
productMismatch:   rejected VALIDATION_ERROR lotProductId=corn inventoryUnchanged=2000
authority:         omitted actingAs rejected NO_AUTHORITY; farm outlet rejected INVALID_COUNTERPARTY
invariants:        pass
```

## Acceptance suite before / after

- Before: 7 pass / 14 fail (all donation calls refused at `NO_AUTHORITY`, plus two latent
  drift failures in schema and year-boundary fixtures).
- After: 23 pass / 0 fail. Two new regression tests were added:
  `FB-01` mismatched product label and `FB-10` dispatcher-level held-lot refusal for
  `donate` and `sell_direct`.

## Golden / reference artifact comparability

No golden or reference-year artifacts were modified or recomputed. No donation behavior
change affects their expected outputs (all previously verified controls still hold).
