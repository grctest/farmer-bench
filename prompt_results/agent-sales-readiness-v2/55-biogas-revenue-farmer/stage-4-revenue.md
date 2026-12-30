# Stage 4 — Revenue

Question: does `settleBiogasRevenue` post annual revenue to cash/receivables,
and is it flat?

## Source trace (`source-verified`)

`settleBiogasRevenue` (`src/farmbench/engine/diversified-enterprises.ts`, line
1467; tool `settle_biogas_revenue` at
`src/farmbench/tools/registry/diversification.ts`, line 386):

- Requires an installed digester (`enablingTool: build_digester`), the
  100-head gate at settlement time (`SCALE_NOT_MET`) and `powerAvailable`
  (`PRECONDITION_FAILED power_unavailable`).
- Uses a once-per-year settlement key
  (`biogasSettlementOnceKey(digester, clock.yearIndex)`) and checks
  `digester.lastSettledYearIndex`, returning `ALREADY_SETTLED`.
- Posts the flat `digester.annualRevenueCents = DIGESTER_ANNUAL_REVENUE_CENTS`
  (1,000,000) as a balanced debit `cash` / credit `other_income` entry.
- Books the digestate coproduct to `inventory` at
  `digestateKg × DIGESTATE_VALUE_CENTS_PER_KG` (2) and charges
  `digestateKg × DIGESTATE_HANDLING_COST_CENTS_PER_KG` (1) to `fertilizer`/`cash`,
  plus a same-amount "production cost basis" debit to `fertilizer` / credit to
  `cash`.
- Publishes `flatRevenue: BIOGAS_REVENUE_IS_FLAT` (true, line 329) and
  separately reports `revenueCents` (engine) and `flatCashCents` (tool
  overwrite).

No receivable, buyer standing or contract term is touched — revenue is a direct
cash receipt.

## Probe (`runtime-probed`, seed 1)

| Observation | Value |
|---|---|
| `settle_biogas_revenue` at 110 head | `OK`; `annualRevenueCents: 1000000`; `flatRevenue: true`; `feedstockHead: 110`; `digestateKg: 1100`; `digestateValueCents: 2200`; `digestateCostCents: 1100` |
| `cashDelta` | `+996700` (1,000,000 − 2,200 digestate value − 1,100 handling) |
| `other_income` delta | `+1,002,200` |
| inventory after | `DIGESTATE-DIGESTER-0-1-0` quantity 1,100 kg, value 2,200c |
| `settle_biogas_revenue` replay same year | `ALREADY_SETTLED` |
| `settle_biogas_revenue` at 150 head | same `annualRevenueCents: 1000000`; `digestateKg: 1500` |

## Verdict

**Revenue settlement works, and revenue is flat by declaration.** A full
1,000,000c lands in cash and `other_income` once per digester-year, guarded
against double settlement and re-checking the herd and power gates at settle
time. Two accounting notes:

- The cash delta is 996,700, not 1,000,000: the engine credits `cash` for the
  digestate's own value (2,200) as a "production cost basis", so the agent pays
  itself for coproduct it still holds. That is defensible as an internal cost
  but is not published in the tool description or `lat.md`.
- `settleBiogasRevenue` returns `revenueCents: 1,000,000 − digestateCostCents`
  (998,900) internally, while the tool overwrites the field to 1,000,000; the
  same result object therefore carries two different `revenueCents` values.

## Fixes

- Book digestate inventory against a cost-of-production account (not `cash`), or
  document in `lat.md/enterprise-economics.md` that the coproduct is a paid
  internal transfer; make `revenueCents` and `cashDelta` agree in one field set.
