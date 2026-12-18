# Stage 2 — Opening and eligibility

Verdict: **Partially functional** — the primary `pledge_collateral` opener enforces eligibility, is idempotent and posts nothing on rejection; but livestock collateral counted in the borrowing base cannot be pledged through it (F-02), and `request_credit` can write a pending pledge that later becomes a live pledge without the warehouse-receipt gate (F-03).

Persona: seed `1`, standard ruleset/opening, 365 days. Evidence: source-verified.

## What the design says

`lat.md/finance.md#Lender covenants and collateral`: "eligible collateral" and the borrowing base bound draws; `recordCollateralPledge` governs pledged assets; a pledged asset cannot be sold until a released lien is recorded. `lat.md/finance-night.md#Settlement trust boundaries`: `recordWarehouseReceipt` binds collateral to stored lots. The post-remediation note adds `#hasWarehouseReceipt`/`#warehouseReceiptKey`.

## Complete trace

- Public tools/actions:
  - `pledge_collateral` (`finance-credit.ts:781`, domain `finance`, action `pledge`, phase `M/A/E`). Provider schema keys include `collateralId`/`collateral_id` (V3), `loanId`/`loan_id`, `collateralValueCents`/`collateral_value_cents` (echoed as ignored), `consent`.
  - `record_warehouse_receipt` (`finance-credit.ts:1362`, action `record_warehouse_receipt`, phase `M/A/E`), enabling tool of the eligibility rejection.
  - Aliases `record_collateral_pledge`/`record_lien_release` (`finance-credit.ts:1409`, `:1421`) forward via `#creditAliasInvoke:98` to the canonical handlers.
  - `request_credit` (`finance-credit.ts#financeCreditToolEntries`, pending-pledge writer at `:492–514`).
- Registration/availability: all four in `financeCreditToolEntries`; no placeholder, no duplicate; phase `M/A/E` for mutations. `availableToolsForState` applies no hidden prerequisite to these finance names.
- Handler:
  - `pledge_collateral` (`787–892`): requires a non-blank `collateralId` (791); for a stored lot requires `hasWarehouseReceipt` (`813–817`) else returns `INELIGIBLE_COLLATERAL` with `enablingTool: 'record_warehouse_receipt'` and unchanged `state`; requires `resolveCollateralValueCents` non-null (`830–845`) else `UNKNOWN_COLLATERAL` with unchanged `state`; records via `recordCollateralPledge` (`862`), writes a deterministic `credit_request_seq`-keyed notice (`868–877`), derives `borrowingHeadroomCents` from persisted funds (`854–857`). `collateralValueCents` caller keys are echoed in `ignoredArgs` (`800–807`), never trusted.
  - `record_warehouse_receipt` (`1368–1400`): validates the lot exists, calls `recordWarehouseReceipt` (engine), idempotent (`alreadyFiled: next === state`), no cash movement.
  - `release_lien` (`898–993`) and `pay_off_lien` (`998–1123`): see stage 3.
  - `request_credit` (`492–514`): any caller-supplied `collateralId` is passed to `recordPendingPledge` with only a blank-id guard; no `resolveCollateralValueCents`/`hasWarehouseReceipt` check.
- Engine mutation:
  - `lender.ts#recordCollateralPledge:637` — idempotent `COLLATERAL_PLEDGE_PREFIX` marker append; `#resolveCollateralValueCents:706` resolves machine (`machineId`/`equipmentId`), structure (`id`) or inventory lot (`id`), and for a lot requires a warehouse receipt and a non-refused outlet decision.
  - `lender.ts#eligibleCollateralFromState:238` — computes `grainWithReceiptsCents`, `livestockWithIdCents` (herds with `animalTag`), `prepaidInputsCents`, `insuredGrowingCropCents`, `ownedLandEquityCents`; `borrowingBaseFromState:314` = `collateralAdvanceCents` at `ADVANCE_RATE_PCT = 60%`.
  - `credit.ts#pledgedCollateralValueCents:962`, `#pledgedCollateralHeadroomCents:992` read `collateral_value:` funds; `deriveCollateralFunds` (`lender.ts:773`) rebuilds them from live pledges.
  - `engine/finance.ts:998–1015` converts a pending pledge into a live `collateral_pledge:` marker at disbursement without re-checking eligibility.
- Scheduler/Night: not applicable to opening; draw capacity is checked in `borrow_operating_line` (`finance.ts:400–467`) using `collateralHeadroomCents`.
- Persisted state/invariants: `programsState.applications` markers (`collateral_pledge:`, `warehouse_receipt:`, `collateral_pledge_pending:`), `programsState.funds` (`collateral_value:`, `credit_request_seq`); validated by `assertProgramsState` (`invariants-extra.ts`) and `assertStateInvariants` (`invariants.ts:127`).
- Observation/ledger/NAV: `get_lender_status` publishes `pledgedCollateral`, `pledgedCollateralIds`, `payoffReadyIds`, `releasedLienIds` (`finance.ts:1647–1763`); `lenderObservation` (`observe.ts:3954`) publishes pledged lots with `warehouseReceipt`/`payoffReady`/`lienReleased`. Pledging itself posts no ledger entry; NAV is unchanged by a pledge (scoring is lien-agnostic, `lat.md/scoring.md`).

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| `pledge_collateral` requires a real asset and, for lots, a state receipt | `finance-credit.ts:808–845`; `lender.ts#resolveCollateralValueCents:706` | source-verified | pass |
| Pledge is idempotent; rejected opening posts nothing | `lender.ts#recordCollateralPledge:637`; `finance-credit.ts:791,818,834` | source-verified | pass |
| Caller value keys ignored; headroom from persisted funds | `finance-credit.ts:800–807,854–857`; `credit.ts#pledgedCollateralValueCents:962` | source-verified | pass |
| Warehouse-receipt writer is a registered, reachable tool | `finance-credit.ts:1362`, `lender.ts#recordWarehouseReceipt:178` | source-verified | pass |
| Livestock counted as eligible but not pledgeable via `pledge_collateral` | `lender.ts#eligibleCollateralFromState:260–265` vs `#resolveCollateralValueCents:706–741` | source-verified | **F-02 (Medium)** |
| `request_credit` pending pledge bypasses the receipt gate at disbursement | `finance-credit.ts:492–514`; `engine/finance.ts:998–1015` | source-verified | **F-03 (Medium)** |
| Refused sale writes a covenant marker (prior LIEN-A) | no `withCovenantMarker(COVENANT_COLLATERAL_SALE_MARKER)` writer exists in `src/` | source-verified | resolved (led to F-01) |
| Covenant markers permanent (prior LIEN-B) | `covenant-markers.ts#covenantMarkerKey:35`; `lender.ts#recordLienRelease:807–811` clears | source-verified | resolved |

## Findings in this stage

- **F-02 (Medium)** — livestock `livestockWithIdCents` contributes to `borrowingBaseFromState` but no pledge writer resolves a herd id, so the advertised livestock collateral line cannot be pledged/locked. Fix and regressions in `findings-and-fixes.md`.
- **F-03 (Medium)** — `request_credit`'s `collateralId` pending-pledge path does not apply `hasWarehouseReceipt`/resolve eligibility, and `engine/finance.ts` converts it to a live pledge at disbursement. Fix and regressions in `findings-and-fixes.md`.
