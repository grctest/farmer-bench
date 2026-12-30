# Shortfall

## Scope

Is `FORWARD_SHORTFALL_PENALTY_CENTS_PER_UNIT` applied as a real buyback on undelivered quantity?

## Live caller chain

- `FORWARD_SHORTFALL_PENALTY_CENTS_PER_UNIT = 15` (`marketing-contracts.ts:136`).
- `settleDueForwardContracts` (`marketing-contracts.ts:1460-1540`):
  - `shortfallAdder = max(0, round(15 × (2 − standing.termsMultiplier)))` (line 1472).
  - `buybackPrice = spotPrice + shortfallAdder` (line 1479).
  - `penaltyCents = round(shortfallQuantity × buybackPrice)` (line 1480).
  - `payOrAccrue(ledger, 'marketing', penaltyCents)` → cash debit first, remainder to `accounts_payable` (lines 1485-1500).
  - On `shortfallQuantity > 0`: `seller_shortfall:<id>` marker, contract `status = 'defaulted'`, `CONTRACT_DEFAULT` notice. The farm's own shortfall does not blacklist the buyer.
- `contractCancelOutcome` (`marketing-contracts.ts:1727`) reuses the same adder for cancellations.

## Probe evidence (`--seed 1`)

- `FWD-0-120-0006`: soybean forward 600 bu, due day 160 morning.
- 200 bu injected; delivered 194 paid (gross 200, 6 bu shrink), **shortfallQuantity = 400**.
- Settlement: `revenueCents 242,064` − `penalty 465,600` = `settlementCents −223,536`; `status = defaulted`.
- `465,600 / 400 = 1,164c/bu` = soybean delivery spot 1,149c + 15c adder → the adder is applied and the **whole market replacement value** is charged, not just 15c/bu.
- Ledger: `marketing` debit 465,600 / `cash` credit 465,600 (paid in cash because cash was sufficient).
- Notice: "Forward contract FWD-0-120-0006 short by 400 bu; buyback 465600c posted to payable BUYBACK-FWD-0-120-0006".
- `get_contract_settlement` returned `shortfallQuantity: 400`, `settlementCents: -223536`.

## Interpretation

The docs' "shortfall penalty" is not a 15c/u fee on undelivered bushels: it is a **buyback at delivery-day spot plus 15c** for the whole short quantity. That is a real economic outcome (the farm must buy replacement grain at market), and it is correctly wired. Agents should be told this formula, because the constant's name (`...PENALTY_CENTS_PER_UNIT`) understates the cost by a factor of the spot price (~77× in this probe).

## Findings

### F-09 (Low) — notice says payable even when paid from cash

See [06-settlement.md](06-settlement.md).

### F-13 (informational) — receipt labels the full buyback as `penaltyCents`

`forwardSettlementReceipt.penaltyCents` is the whole spot+adder buyback, while the published constant name suggests a 15c/u penalty. This is an observability/naming mismatch rather than a defect; exposing the `spot` and `adder` components separately would make the receipt auditable.

## Status

- Evidence class: `runtime-probed` + `source-verified`.
- Outcome: **pass** — the buyback is a real cash/AP posting on undelivered quantity; the naming and notice wording are misleading.
