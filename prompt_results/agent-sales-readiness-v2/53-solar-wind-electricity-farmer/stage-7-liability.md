# Stage 7 - Liability

- Status: **booked, NAV-read and dischargeable**, but there is no end-of-life
  trigger and retirement leaves the capital asset on the ledger.
- Docs: `lat.md/enterprise-economics.md` (Energy lifecycle),
  `lat.md/scoring.md` (NAV and outcomes), `lat.md/finance.md` (Ledger,
  Obligations).
- Seed: `1`. Probe: convert 1 acre, read ledger balances and NAV, then
  `retire_enterprise {target: 'energy'}`.

## What works

- Conversion books the 10% liability once behind
  `decommission-book:<site lifecycle>`: `losses` debit, `accounts_payable`
  credit 90,000c (`src/farmbench/engine/diversified-enterprises.ts#convertFieldToEnergy`,
  lines 728-784). A replay is refused by the same once key.
- NAV reads it once: `src/farmbench/engine/scoring.ts#computeNav` includes
  `obligations`, and `outstandingObligationsCents` adds
  `accountBalanceCents(state.ledger, 'accounts_payable')` (lines 1554-1585).
  Probe: NAV after conversion 22,169,000c, exactly 450,000c below the opening
  22,619,000c (capital 900,000 - structure 540,000 + liability 90,000).
- `src/farmbench/engine/diversified-enterprises.ts#retireDiversifiedEnterprise`
  is a real discharge, not an advisory note. Probe: `realizedProceedsCents:
  540000`, `decommissionCashPaidCents: 90000`, `releasedDecommissionLiabilityCents:
  90000`, `unpaidDecommissionCents: 0`, AP 90,000 -> 0, cash 9,100,000 ->
  9,550,000. It is once-keyed per asset and refuses with `INSUFFICIENT_FUNDS`
  when cash plus proceeds cannot cover the payable (lines 1436-1450).
- The structure sale path is correctly blocked while the site is live
  (`src/farmbench/tools/registry/structures.ts#structureInUse`, lines 134-153:
  `PRECONDITION_FAILED`, reason "structure backs an energy site", enabling
  `retire_enterprise`) - probed.

## What is broken or missing

1. **No end of life.** An energy site never expires or reaches a
   decommissioning trigger; the payable is discharged only if the agent
   chooses `retire_enterprise`. In a 365-day run it therefore always remains on
   the books at the terminal mark (correctly as a liability), and the "debit
   cash at end of life" mechanic does not exist.
2. **Retirement leaves the 900,000c `equipment` asset on the ledger.**
   Conversion debits `equipment` (line 757-766); retirement removes the
   structure and discharges the payable but posts no equipment credit (lines
   1407-1548). Probe after retirement: `equipment` balance still 900,000c while
   the farm holds no matching asset. The disposal proceeds are booked to
   `other_income` instead of against the asset basis.
3. **Partial discharge can orphan liability.** The discharge once key is
   written with whatever AP was available (`amountCents = min(liability,
   remainingPayable)`), so a later AP increase for the same asset can never be
   discharged; `unpaidDecommissionCents` reports it but no tool can settle it.
4. **Structure repair is effectively unavailable on an energy-only farm.**
   `src/farmbench/tools/registry/machinery-repair.ts#repair_structure` requires
   a completed construct order bound to the same structure and a loader
   (lines 522-560), and energy sites are created without
   `lastConstructWorkOrderId`/`constructReady`. Creating that construct order
   goes through `src/farmbench/tools/registry-work-orders.ts` where the energy
   field gate returns `FIELD_IS_ENERGY_SITE` (lines 964-966) when the energy
   field is the resolved field. Monthly wear
   (`src/farmbench/engine/finance/structure-wear-night.ts#structuresWearNight`,
   0.5 points per 30 days) therefore derates capacity with no direct repair.
5. **The diversified invariant does not cross-check the lifecycle.**
   `src/farmbench/engine/state/invariants-extra.ts#assertDiversifiedState`
   bounds meter values but does not require unique energy-site ids, a matching
   structure, or `field.energyUse` parity with the site list.

## Fix

- Add a defined end-of-life (or season-end) decommission trigger, or document
  explicitly that retirement is the only discharge and add a decommission
  deadline/enabling tool to the observation.
- In `retireDiversifiedEnterprise`, credit `equipment` for the asset's capital
  basis and book the proceeds against it (asset disposal), leaving only the
  true gain/loss in income; keep the payable discharge as is.
- Make the discharge keyed to the full liability and refuse a partial
  discharge, or allow a later top-up discharge.
- Let `repair_structure` price an energy site without a construct order (or
  exempt energy structure construct orders from the field energy gate).
- Extend `assertDiversifiedState` with unique site ids and site/structure/field
  parity.
