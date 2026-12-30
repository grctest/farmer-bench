# Stage 7 — Liability

**Question:** does decommission actually debit cash at end of life, or stay an
advisory note?

## Docs

- `lat.md/enterprise-economics.md` (Energy lifecycle) — decommission has one
  book, one NAV read and one discharge: booked once, read once through
  `accounts_payable`, and discharged once at retirement behind a
  `decommission-discharge:` once key; retirement is refused with
  `INSUFFICIENT_FUNDS` when cash plus proceeds cannot cover it.
- `lat.md/land-water.md#Farm utilities` — durable farm assets and their
  capital treatment.

## Source trace

- Booking — `convertFieldToEnergy`
  (`src/farmbench/engine/diversified-enterprises.ts:823`, the
  `decommission-book:` posting to `losses`/`accounts_payable`).
- NAV read — `computeNav` (`src/farmbench/engine/scoring.ts:1676`) consumes
  `accountBalanceCents(state.ledger, 'accounts_payable')`.
- Discharge — `retireDiversifiedEnterprise` (`diversified-enterprises.ts:1640`),
  reached from the public `retire_enterprise` tool
  (`src/farmbench/tools/registry/diversification.ts:701`).
- Guards: `SALE_REQUIRES_LIEN_RELEASE` on pledged sites; `INSUFFICIENT_FUNDS`
  when cash + proceeds < payable.

## Runtime probe (`--seed 1`)

`probes/probe-energy-loop.seed1.out`:

- After conversion, `accountsPayable: 90000`.
- `retire_enterprise {target: "energy"}` → `OK`:
  - `realizedProceedsCents: 540000`
  - `releasedDecommissionLiabilityCents: 90000`
  - `decommissionCashPaidCents: 90000`
  - `unpaidDecommissionCents: 0`
  - `cashDelta: 450000`, `accountsPayableAfter: 0`
  - `fieldEnergyUseAfter: null`, `energySitesAfter: 0`

## Verdict

**Pass with a design note (F-53-5, low).** The decommission is a real cash
discharge on divestiture, not advisory. There is no scheduled end-of-life
mechanic; the liability stays on the books until the agent retires the asset.

## What works

- The liability is booked at conversion (10% of capital), so the NAV cost is
  visible immediately.
- Discharge is exactly-once per asset and is refused if cash cannot cover it.
- Retirement also removes the structure, field seam and site together.

## What is broken/missing and fix

- **F-53-5 (low):** if the design intends an automatically reached end of life,
  add a published lifetime and a Night auto-retire path using the same
  `decommission-discharge:` key. Otherwise, the current docs already describe
  divestiture-time discharge, so no code change is required; consider an
  observation note that the liability is divestiture-triggered.

