# Stage: buyer default, haircut and standing

## Evidence matrix

| Stage gate | Result | Evidence |
| --- | --- | --- |
| Exposed | yes | `BUYER_DEFAULT_HAIRCUT_PCT` `src/farmbench/engine/marketing-contracts.ts:148`; `buyerDefaultKey` `:151`. |
| Reachable | **no writer** | Read at `:836-841`; cleared at `:301-313`; viewed at `observe-views.ts:1382`; **no code appends the marker**. |
| Executed | source-verified, not re-probed | No dispatcher probe authorized. |
| Effective | only for externally seeded state | Haircut applies iff the marker already exists. |
| Observable/recoverable | yes | `NOTICE-BUYER-DEFAULT`, `COLLECTION_PENDING` (`marketing-contracts.ts:952-969`). |
| Settled/durable | yes | Blacklist and counterparty standing persist (`:930-950`). |
| Repeatable/economical | yes | Blacklist blocks re-sign (`:479-491`). |

## Per-stage trace

- Tool/schema: deferred-pay settlement (Night, evening phase).
- Registration/availability: `buyerDefaults` is
  `applications.includes(buyerDefaultKey(contract.id))`
  (`marketing-contracts.ts:836-838`).
- Handler: `haircutCents = round(receivable * BUYER_DEFAULT_HAIRCUT_PCT)`;
  `paidCents = receivable - haircut` (`:839-842`).
- Engine mutation: on a default it posts the haircut to `marketing`, pays the
  rest, increments `defaults`, blacklists the buyer and drops standing by 25
  (`:930-950`).
- Scheduler/Night caller: `settleDueForwardContracts`.
- Persisted state/invariants: `marketSalePaths.blacklistedBuyers`,
  `counterpartyStanding`.
- Observation/alert: default and collection notices.
- Ledger/NAV: receivable closes; haircut to `marketing`.
- Re-sign: `signForwardContract` returns `BUYER_BLACKLISTED` for a blacklisted
  buyer (`:479-491`), and `buyerStandingBlock` returns `BUYER_SUSPENDED`
  (`buyer-standing.ts:148-155`).
- Source symbol file:line: `marketing-contracts.ts:148-163,301-313,479-491,812-969`;
  `buyer-standing.ts:120-155`; `observe-views.ts:1382-1409`.
- Evidence class: source-verified.

## Conclusion

The haircut and standing logic are correct **if** the marker exists, but no
engine path creates it, so the buyer-default outcome is not reachable in a
normal run (F1). Re-signing with a defaulted buyer is correctly blocked once a
default has been recorded.
