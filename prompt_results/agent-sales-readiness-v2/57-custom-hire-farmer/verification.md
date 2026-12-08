# Verification

## Fixed evidence setup

- Seed: 42 (the brief's fixed evidence seed; the prompt mentions `--seed 1` only as an example).
- Ruleset: current.
- Opening scenario: standard diversified farm.
- Horizon: 365 days.
- No dispatcher probe was authorized, so runtime results are **not re-probed**.

## Evidence classes used

- **source-verified**: read in current source with `file:line`.
- **committed-artifact**: not used (no committed custom-hire report was trusted over source).
- **runtime-probed**: none.
- **historical**: none.

Source arithmetic can prove a double-pay key is day-scoped; it cannot prove the dispatcher chooses
the custom-work branch for a real agent. That branch is marked "not re-probed".

## What was verified (source)

- Both tools are registered exactly once in `financeToolEntries`
  (`src/farmbench/tools/registry/finance.ts:2327`, `:2380`).
- `post_custom_offer` accepts caller rate/units and persists them on the programs seam
  (`finance.ts:2339-2375`).
- `record_ancillary_income` resolves rate/units only from a posted offer, rejects caller rate/units
  into `ignoredArgs`, enforces cumulative phase and season caps, and posts a balanced ledger entry
  (`finance.ts:2412-2589`, `:2671-2750`).
- The completion once-key includes the current day, not the order completion day
  (`finance.ts:2526-2529`), and `completedHarvestWorkEvidence` never consumes the order
  (`finance.ts:178-206`).
- `daysLate`, `completed`, `ownerHours`, `fuelCents`, `laborCents`, `wearCents`, `travelCents` are
  all read from caller input (`finance.ts:2540-2541`, `:2591-2612`).
- The standing hit uses `adjustReputation` only (`finance.ts:2787-2796`), while the canonical
  `applyCustomWorkStandingHit`/`postCustomWorkStanding` also move neighbour standing
  (`src/farmbench/engine/finance.ts:200-218`, `src/farmbench/engine/community.ts:607-623`).
- Several engine helpers are published but have no live caller:
  `resolvePublishedCustomWorkRates`, `postCustomWorkLateLiability`, `customWorkCompletionKey`,
  `isCustomWorkSettled` (`src/farmbench/engine/finance.ts:80`, `:142`, `:228`, `:236`).
- The scripted 365-day run and the 57-custom-hire reference lens exercise **wage-only** ancillary
  income, never a posted custom-work offer (`src/farmbench/runner/scripted.ts:703-706`,
  `:1276-1284`, `src/farmbench/runner/lifecycle-drivers-environmental.ts:1495-1511`).

## What could not be verified

- Actual cash landing in a 365-day run (no harness run authorized).
- Whether the model dispatcher ever selects `post_custom_offer` then `record_ancillary_income`.
- Whether a real neighbour offer is ever observed, because observation reads a different offer
  source than the accept path.

## Queries / rg patterns used

- `record_ancillary_income|customWorkMarginCents|customWorkLateLiabilityCents|customWorkStandingHit|cappedAncillaryIncomeCents|ancillaryDominanceGuard`
- `ancillary|custom.?work|custom.?hire|dominance|standing` (scoped to `lat.md`)
- `resolvePublishedCustomWorkRates|postCustomWorkLateLiability|customWorkCompletionKey|isCustomWorkSettled|recordCustomWorkSale|applyCustomWorkStandingHit`
- `publishedCustomWorkOffers|customWorkBuyerStanding`
- `function completedHarvestWorkEvidence|function adjustReputation`

## Enhancement pass

### Re-verified against current source

- `record_ancillary_income` handler: offer gate, caller rate/units in `ignoredArgs`,
  phase/season accumulator, liability cap, margin call, ledger entries and standing path
  (`src/farmbench/tools/registry/finance.ts:2383-2821`).
- `post_custom_offer` caller rate/units and application-seam persistence (`finance.ts:2330-2377`).
- Day-scoped completion key and unconsumed harvest evidence (`finance.ts:178-206`, `:2526-2539`).
- Shared ancillary helpers and their live callers (`src/farmbench/engine/ancillary-income.ts`).
- Canonical custom-work helpers (`src/farmbench/engine/finance.ts:80-269`):
  `resolvePublishedCustomWorkRates` and `postCustomWorkLateLiability` still have zero callers;
  `customWorkCompletionKey`/`isCustomWorkSettled` are used only inside `recordCustomWorkSale`.
- `accept_custom_job` / `quote_custom_job` settlement (`src/farmbench/engine/custom-job-market.ts:329-547`,
  `src/farmbench/tools/registry/market-channels.ts:1270-1311`): phase cap not accumulated; caller
  `daysLate`/`completed` accepted despite persisted `deadlineDay`.
- Offer observation source (`src/farmbench/engine/observe-views.ts:1310-1331`) vs accept-path offers
  (`custom-job-market.ts:222-276`).
- Standing stores (`src/farmbench/engine/community.ts:570-623`,
  `src/farmbench/engine/reputation.ts:205-269`).

### Could not be re-verified

- Runtime cash landing for a posted offer: no dispatcher probe was authorized (seed 42, current
  ruleset, "standard diversified farm", 365 days if it is ever run).
- Whether the dispatcher enforces the declared `M/A/E` phase for `record_ancillary_income` (the
  night->evening remap is dead code if it does).

### Queries used (grep over `src/farmbench`, then reads)

- `record_ancillary_income|post_custom_offer|customCompletionKey|completedHarvestWorkEvidence`
- `cappedAncillaryIncomeCents|ancillaryDominanceGuard|customWorkMarginCents|customWorkLateLiabilityCents|customWorkStandingHit`
- `customWorkCompletionKey|isCustomWorkSettled|recordCustomWorkSale|applyCustomWorkStandingHit|postCustomWorkLateLiability|resolvePublishedCustomWorkRates`
- `publishedCustomWorkOffers|buyer_contact_id|accept_custom_job|quote_custom_job`

### Evidence-class summary

- source-verified: all 11 original findings and NEW-01.
- committed-artifact: lens 57 is a committed wage-only counterfactual
  (`src/farmbench/runner/lifecycle-drivers-environmental.ts:1495-1511`).
- runtime-probed: none.
- historical: none.

### Dispositions

10 confirmed, 1 corrected (F57-04), 0 invalidated, 1 new (NEW-01).
