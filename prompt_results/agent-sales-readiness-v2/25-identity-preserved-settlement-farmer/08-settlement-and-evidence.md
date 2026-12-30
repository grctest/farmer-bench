# Stage 8 — Settlement and evidence

Does a fixed-seed 365-day year show the value actually landing in cash, receivables,
NAV or buyer standing, or is the mechanic cosmetic?

## Probe

`run/probe-season.ts` runs one seed-1 season through the public tool surface
(`createRun({ seed: '1' })`). A documented precondition places the clock on day 110 (inside
corn's Apr 15–Jun 5 planting window) and then runs 255 days of real phase ticks to day 365:

1. day 110 — sign `ip_corn` and `ethanol_processor` contracts (deliveryDay 240), file every
   required programme document, `record_isolation` on `F-001` at 60 m.
2. day 110 — inject a `seed-corn` lot (`seedLot.purity = 0.99`, `traitLicensed: true`),
   configure the planter, `plant_field` with the seed lot pinned.
3. harvest when every zone reaches `mature`.
4. after harvest — dry with real `manage_storage dry_batch` shifts, then `record_isolation`,
   `clean_implement`, `prep_bin`, `sample_lot` and `settle_specialty_contract` for both
   contracts, then one `sell_spot` comparison.

## Result

The seed-1 year produced a real corn crop but **never reached a specialty settlement**:

```
EVENT 110 sign_setup  {ipCornContract:"SPEC-0-110-ip_corn-1", ethanolContract:"SPEC-0-110-ethanol_processor-2", iso:"OK"}
EVENT 110 plant       {code:"OK", orderId:"WO-001"}          // seed-corn, seedLotId pinned
EVENT 239 harvest     {code:"QUEUED", day:239}                // zones reached mature
... days 240..365: no corn lot ever appeared; inventory empty at year end
DONE  {cashCents: 1709463, navCents: 4888091, contracts: [ip_corn (settledLotIds:[]), ethanol_processor (settledLotIds:[])]}
```

The harvest work order queued on day 239 and did not complete under the season's natural
work window (the probe did not fast-forward a dry window or reset the combine, unlike the
isolated arm probes). The contracts were never settled, `settledLotIds` stayed empty, and no
specialty cash landed.

That is not a defect in the lens itself — a real agent would poll `get_work_order_status`
and wait for an open window — but it does mean **a blind 365-day run yields zero evidence of
the value flow unless the agent actively manages the harvest window**. It is a reminder that
the seasonal work-order gating sits in front of the whole specialty chain.

## Where the value lands (seed-1 fast-forwarded arms)

The money is real and observable once a lot reaches a settlement; `run/probe-identity-preserved.ts`
runs the same dispatch chain with the harvest fast-forwarded (stand set mature at day 265,
work window opened, combine condition reset — the same documented precondition the
certification-premium audit uses), then does real `harvest_field`, `sample_lot` and
`settle_specialty_contract` calls:

| Arm | Settlement | Cash delta | Value lands in |
|---|---|---|---|
| `ETHANOL` (gates waived) | `OK`, 100 bu at 411c/bu (386 market + 25 IP premium) | **+41,100c** | **cash** (`finance.cashCents`, `crop_sales` ledger) |
| `IP_CORN` (identity gates) | `IDENTITY_GATES_FAILED`, failed `["approvedSku","cleanout","offType"]` | **0** | — (lot not consumed) |
| `NOCONTRACT` (no contract) | `OK`, 100 bu at 411c/bu | **+41,100c** | **cash** — contract bypass |
| canola `diversion:'feed'` | `OK`, 100 bu at 1,010c/bu (1,050 − 40 discount) | **+101,000c** | **cash** — the only failed-lot discount |

`NAV` moves only through cash: `postSpecialtySettlement` posts a `cash` / `crop_sales` ledger
entry and there is no specialty-specific NAV or receivable line. `buyerStanding` is never
touched by the specialty settlement (`markets-specialty.ts` has no standing call), so the
"counterparty standing" trap in the programme terms is cosmetic.

## Conclusion

- The IP value flow is **real cash** where it fires, not a notice — but it fires only for the
  non-identity `ethanol_processor` programme and pays with no contract.
- For the identity-preserved programmes the value flow **does not fire at all**: a real
  harvested corn lot cannot clear `approvedSku`/`offType` (Stage 3, F1).
- The 365-day run additionally shows the specialty chain is reached only after the seasonal
  work-window gate; a run that never opens that window never sees any specialty money.
