# Stage 7 - Observation and alerts

Evidence class: source-verified unless labelled otherwise. Runtime: not re-probed.

## Surfaces

1. `get_lender_status` (`registry/finance.ts`): borrowing base, covenant results and inputs,
   NAV, review window, package, line limit, persisted limit/spread, rollover, standing band,
   rating, `primePct`, `rateBps` (persisted), `pledgedCollateral` rows
   (`valueCents`, `lienRelease`, `lienPayoff`, `pledged`), `pledgedCollateralIds`,
   `payoffReadyIds`, `releasedLienIds`, `enforcementActive`, `nextCovenantCheckDay`,
   `defaultedLoanId`, term loans, `nextDue`, `ignoredArgs`.
2. `get_credit_status` / `finance.ts` deadline lines: `line_due`, `covenant_check`, loan
   due, futures expiry, contract delivery, contract appeal.
3. `buildObservation`: finance alerts and deadlines from the same obligation items; a
   high-severity finance alert fires when payables exceed cash.
4. Notices: `COLLATERAL_PLEDGED`, `LIEN_RELEASED`, `COVENANT_WAIVER`, `COVENANT_DEFAULT`,
   `OPERATING_LINE_FROZEN`, plus the blocked-sale refusal codes with `enablingTool`.

## Disclosure quality

- Collateral status: yes, per pledged id with payoff/release flags.
- Next deadline: yes (`nextCovenantCheckDay`, `nextDue`, deadline lines).
- Next enabling tool: yes on refusals (`pay_off_lien`/`release_lien`) and on
  `INELIGIBLE_COLLATERAL` (`record_warehouse_receipt`).
- Hidden state: the pledge marker records no holder or loan id, so the readout cannot say
  which debt a pledge secures (LIEN-07). The blocked-sale covenant marker is visible only
  indirectly through the covenant result.

## Evidence matrix

| Claim | Evidence | Class |
| --- | --- | --- |
| Readout exposes pledge/release state | `get_lender_status` | source-verified |
| Deadlines are projected | `registry/finance.ts`; `observe-alerts.ts` | source-verified |
| Refusals name enabling tools | `lienSaleDecision`; `pledge_collateral` | source-verified |

## Verdict

Fully functional for observation of the recorded state; the missing loan binding is a state-model gap (LIEN-07), not a readout bug.
