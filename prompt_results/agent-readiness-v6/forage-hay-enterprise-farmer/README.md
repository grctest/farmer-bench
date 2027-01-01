# Prompt: The forage-and-hay enterprise farmer

Audit report for `prompts/scenario-prompts/23-forage-hay-enterprise-farmer.md`.
Re-derived source-first from the current tree on 2026-12-28. No live model
provider was invoked and the fixed-seed dispatcher probe was not run (no
operator authorization was supplied for a probe), so every runtime claim below
is explicitly marked as not re-probed.

## Audit header

| Field | Value used throughout this report |
|---|---|
| Seed | `--seed 1` (fixed; not re-probed) |
| Ruleset | `realism_v1` (default from `resolveRunConfig`), `standard` difficulty, default spatial config |
| Opening scenario | `standard` (`buildStartingState`; one 40-acre field `F-001`, $100,000 cash, opening grain fleet) |
| Horizon | 365 days (year 0, day 1 through day 365) |
| Runtime status | not re-probed — source-only pass |

Evidence classes used:

- **source-verified** — read directly from the current tree.
- **committed-artifact** — recorded in a committed file (tests, docs, prior reports).
- **runtime-probed** — observed from an executed fixed-seed dispatcher run (none in this pass).
- **historical** — prior audit note, not current proof.

## Verdict (post-remediation, 2026-12-31)

**Functional in source (source-verified); runtime still not re-probed.**

- **Technical support:** the forage loop is implemented end-to-end in source and
  all nine findings from the 2026-12-28 audit are resolved and covered by
  targeted regression tests (see `findings-and-fixes.md#implementation-status`).
  This covers the year-boundary `manage_forage action=status` read, the pasture
  mow default, advertised action/operation tokens, the budget alias, an
  unconditional `cutWindow`, labelled provenance/all-inventory cover days, a
  dedicated lab-fee account, the harvest-window advisory and corrected wet-bale
  documentation, and the `sell_forage` product/crop contract.
- **Economic result:** **not verified**. No fixed-seed dispatcher probe or live
  model run was authorized, so seed-1 profitability remains unclaimed; the
  source-derived arithmetic from the original audit is preserved below.

## Post-remediation stage index

| Stage | Document | Stage verdict |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Functional in source; status read and cut-window defects fixed and tested |
| 2. Establishment | [stage-2-establishment.md](stage-2-establishment.md) | Functional in source; runtime not re-probed |
| 3. Cutting and curing | [stage-3-cutting-curing.md](stage-3-cutting-curing.md) | Functional in source; pasture default, advisory and wet-bale docs fixed and tested |
| 4. Baling and storage | [stage-4-baling-storage.md](stage-4-baling-storage.md) | Functional in source; runtime not re-probed |
| 5. Budget, labs, and use | [stage-5-budget-labs-use.md](stage-5-budget-labs-use.md) | Functional in source; budget, cover basis and lab account fixed and tested |
| 6. Sale | [stage-6-sale.md](stage-6-sale.md) | Functional in source; product/crop contract fixed and tested |
| 7. Profit and repeatability | [stage-7-profit.md](stage-7-profit.md) | Functional in source; repeat cycle available, runtime not re-probed |

## Post-remediation findings summary

| Id | Severity | Status | Finding |
|---|---|---|---|
| F-01 | Critical | Implemented and verified | `manage_forage action=status` no longer throws at the year boundary (bounded forecast already in tree; regression added) |
| F-02 | Medium | Implemented and verified | Partial-pasture mow uses the validated pasture acreage; failed completions emit a structured notice |
| F-03 | Medium | Implemented and verified | Action/operation enums and valid-value replies are published |
| F-04 | Low | Implemented and verified | Numeric `budget` is an alias for `targetHeadDays`; only `note` sets the note |
| F-05 | Low | Implemented and verified | `cutWindow` is published unconditionally in status |
| F-06 | Low | Implemented and verified | All-inventory cover readout plus basis labels; emergency-feed lot id collision fixed |
| F-07 | Low | Implemented and verified | Forage lab fee posts to a dedicated `laboratory` account |
| F-08 | Low | Implemented and verified | Non-blocking `harvestWindow` advisory added; wet-bale docs corrected |
| F-09 | Medium | Implemented and verified | `sell_forage` names `product` and accepts `crop` hay/silage as a fallback |

## Pre-remediation snapshot (2026-12-28 audit, preserved)

### Verdict

**Partially functional.**

- **Technical support:** the forage loop is implemented end-to-end in source —
  single `manage_forage` entry with `schedule|test|budget|status`,
  `sell_forage`, scheduler completion into windrow/lot state, live
  `advanceForageNight` caller inside the Night labour system, delayed RFV test,
  budget closure, invariants and observation/NAV settlement. However a
  source-verified **Critical** harness-error defect exists at the year boundary
  (`manage_forage action=status` on days 360–365), and three **Medium** defects
  plus four **Low** drifts were found (see `findings-and-fixes.md`). Runtime
  success was **not** probed.
- **Economic result:** **not verified**. Source-derived arithmetic shows the
  persona is economically reachable (one 40-acre alfalfa cut can be produced
  and sold, and the opening fleet plus cash can buy or lease the mower/baler),
  but seed-1 profitability is not established without a dispatch probe and is
  not claimed here.

### Stage index (pre-remediation)

| Stage | Document | Stage verdict |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Partially functional (year-boundary status crash) |
| 2. Establishment | [stage-2-establishment.md](stage-2-establishment.md) | Functional in source; runtime not re-probed |
| 3. Cutting and curing | [stage-3-cutting-curing.md](stage-3-cutting-curing.md) | Partially functional (pasture mow default, crop window) |
| 4. Baling and storage | [stage-4-baling-storage.md](stage-4-baling-storage.md) | Functional in source; runtime not re-probed |
| 5. Budget, labs, and use | [stage-5-budget-labs-use.md](stage-5-budget-labs-use.md) | Functional in source; runtime not re-probed |
| 6. Sale | [stage-6-sale.md](stage-6-sale.md) | Functional in source; runtime not re-probed |
| 7. Profit and repeatability | [stage-7-profit.md](stage-7-profit.md) | Partially functional (year-boundary crash; repeat cycle needs Y1) |

### Findings summary (pre-remediation)

| Id | Severity | Finding |
|---|---|---|
| F-01 | Critical | `manage_forage action=status` throws RangeError (HARNESS_ERROR) on days 360–365 |
| F-02 | Medium | Default `mow_forage` on a partial-pasture field silently completes with no windrow |
| F-03 | Medium | `manage_forage` action/operation tokens are not advertised in description/schema or error replies |
| F-04 | Low | `budget` arg is typed number in schema but read as the note string |
| F-05 | Low | `cutWindow` is omitted from `manage_forage status` when there is no windrow |
| F-06 | Low | `coverDays` excludes emergency-feed and pasture-cut hay that `budgetClosure` counts |
| F-07 | Low | Lab test is posted to the `crop_protection` ledger account; no `lab`/testing account or hint |
| F-08 | Low | `mow_forage` ignores the crop harvest calendar/stage; docs overstate the wet-baling gate |
| F-09 | Medium | `sell_forage` requires `product` (not the common `crop` key) with no hint |

## Notes on prior implementation notes

- **F23-01 — fixed (source-verified).** `sell_forage` now prefers the lot's
  persisted `storageQuality.cropId` and echoes a conflicting caller `cropId`
  (`src/farmbench/tools/registry/markets.ts`, `ignoredForageCrop`).
- **F23-A — fixed in current source (source-verified).** `advanceForageNight`
  now posts the matching `losses`/`inventory` ledger entry for Night spoilage
  (`src/farmbench/engine/forage.ts`). The note describing it as still open is
  stale relative to this tree.
- `VALUE_ADDED_PENDING_EXPIRY_DAYS` (`src/farmbench/engine/observe-alerts.ts`)
  and the warehouse-receipt helpers (`src/farmbench/engine/lender.ts`) exist but
  are not used by the forage path; they are out of scope for this persona.

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [stage-1-orientation.md](stage-1-orientation.md)
- [stage-2-establishment.md](stage-2-establishment.md)
- [stage-3-cutting-curing.md](stage-3-cutting-curing.md)
- [stage-4-baling-storage.md](stage-4-baling-storage.md)
- [stage-5-budget-labs-use.md](stage-5-budget-labs-use.md)
- [stage-6-sale.md](stage-6-sale.md)
- [stage-7-profit.md](stage-7-profit.md)
