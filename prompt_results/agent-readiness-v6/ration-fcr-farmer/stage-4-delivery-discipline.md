# Stage 4 - Delivery discipline (sequential shares, bunk, switch penalties)

Verdict: **Fully functional**. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `manage_livestock action=feed` with `components`, `rationId`, `quantityKg`, `phase`, `transitionDays`, `bunkCmPerHead`, plus `mix_tmr`. |
| Reachable | pass | Integer kilograms from a real lot; the handler rejects a short lot before mutation (RF-01 resolved). |
| Executed | pass | `src/farmbench/engine/livestock-reserves.ts#allocateSequentialShares` splits the delivered feed across herds; `#hungerTierForShare`/`#thirstTierForShare` classify it. |
| Effective | pass | `src/farmbench/engine/livestock-ration.ts#assessBunkSpace` is consumed by `herdDiscipline` (`livestock-husbandry.ts:511`) so bunk crowding discounts intake; `#rationSwitchPenalty` is applied at `livestock-husbandry.ts:363` and in `observe-alerts`, with the advertised transition discount for `transitionDays`. |
| Observable / recoverable | pass | Rejected feed leaves inventory intact; the switch penalty is disclosed in the response. |
| Settled / durable | pass | Each consumed component lot is debited once in integer shares. |
| Repeatable / economical | pass | A repeated feed call cannot consume the same lot twice because the lot quantity is persisted. |

## Trace

- Tool: `manage_livestock {action:'feed'}`.
- Registration: livestock registry.
- Handler: `feedLivestock` (`registry-livestock.ts:516`).
- Engine: `allocateSequentialShares`, `hungerTierForShare`, `thirstTierForShare`, `assessBunkSpace`, `rationSwitchPenalty`, `herdDiscipline`.
- Night caller: `advanceHerdForTick`.
- Persisted state: herd reserves, lot quantities.
- Observation/alert: ration readout in `observe-alerts`.
- Ledger/NAV: feed inventory value removal.
- Exact symbols as above.

## Notes

No defect found.
