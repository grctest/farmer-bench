# Stage 6 - Observation and alerts

Evidence class: source-verified unless labelled otherwise. Runtime: not re-probed.

## What is disclosed

- `get_lender_status` (`registry/finance.ts`): borrowing base, pledged collateral rows with
  `collateralId`, `valueCents`, `pledged`, `lienPayoff`, `lienRelease`, plus
  `payoffReadyIds`, `releasedLienIds`, `pledgedCollateralIds`, `nextDue`,
  `nextCovenantCheckDay`, enforcement state.
- Refusals carry `enablingTool` (`pay_off_lien`/`release_lien`) and the pledge refusal names
  `record_warehouse_receipt`.
- `buildObservation` projects finance alerts/deadlines from the same obligation items; a
  high-severity alert fires when payables exceed cash.
- Notices: `COLLATERAL_PLEDGED`, `LIEN_RELEASED`.

## Gap - WR-08

There is no receipt observation view. An agent cannot list which inventory lots carry a live
warehouse receipt (and are therefore eligible collateral) from any readout; `get_lender_status`
lists only already-pledged collateral. The agent must remember its own prior
`record_warehouse_receipt` calls or re-attempt a pledge. `get_inventory` does not expose the
receipt marker.

## Evidence matrix

| Claim | Evidence | Class |
| --- | --- | --- |
| Lender readout exposes pledge/release | `get_lender_status` | source-verified |
| Refusals name enabling tools | `lienSaleDecision`; `pledge_collateral` | source-verified |
| No receipt view | no readout reads `hasWarehouseReceipt` except eligibility | source-verified |

## Verdict

Partially functional: the pledged state is observable, the receipt state is not (WR-08).
