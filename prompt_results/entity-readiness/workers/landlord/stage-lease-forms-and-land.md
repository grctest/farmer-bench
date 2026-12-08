# Stages 9 and 10 — Specific duties: lease forms; interaction with land, finance and events

## Verdict
- Stage 9: **Partially functional**.
- Stage 10: **Partially functional**.

## Evidence matrix
| Stage | Public tool / schema | Registration / availability | Handler | Engine mutation | Night / scheduler | Persisted state | Observation / alert | Ledger / NAV | Exact symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| 9 | fixed cash rent | `annualRentCents` | lease-engine | flat rent | Night | agreement | settlement | NAV | `lease-engine.ts:559` | source-verified |
| 9 | flex rent | `flexLeaseRentCents`, `flexLeaseRentWithTriggerCents` | lease-engine | index/trigger rent | Night | agreement | settlement | NAV | `lease-engine.ts:570-585` | source-verified |
| 9 | crop-share | `cropShareSettlement`, `landlordSharePct` | lease-engine | revenue/input split | Night | scheduled item | reservation notices | NAV | `lease-engine.ts:505-525` | source-verified |
| 9 | pasture/grazing | `lease_pasture` lease form | leases registry | per-acre/per-AUM rent; pasture acres and forage | season | agreement + field pasture state | readout | rent | `tools/registry/leases.ts:1195-1384`; `lease-engine.ts:557` | source-verified |
| 10 | lease binds field | `LeaseAgreement` field references | lease-engine | field availability | season | agreements | readout | NAV | `lease-engine.ts:244-272` | source-verified |
| 10 | events | landlord renewal/rent calls/clawbacks | events engine | persisted mutation | phase | events | notices | cash/NAV | `events-markets` (docs) | not re-verified |
| 10 | crop-share output sale | reserved lot sold through normal market | lease-engine | market sale | Night | lot | settlement | NAV | `lease-engine.ts:1306-1361` | source-verified |

## Trace
The three cash-like forms are distinct: fixed cash rent is flat (`lease-engine.ts:559`), flex rent
responds to an index/trigger (`lease-engine.ts:570-585`), and crop-share splits grain revenue and
input cost between landlord and tenant and can require selling a reserved lot
(`lease-engine.ts:505-525,1306-1361`). Leases carry a landlord id and bind land state
(`lease-engine.ts:244-272`), and crop-share output reaches the market only through the normal
reserved-lot sale path, so grade/price gates are not bypassed.

## Limits
- I did not verify that grazing/pasture leases are a distinct selectable form affecting land state;
  the prompt claims four forms. Marked not re-verified.
- I did not trace landlord-triggered events mutating persisted state. Not re-verified.

## Enhancement pass note
The grazing form was traced: `lease_pasture` (`tools/registry/leases.ts:1195-1384`) prices per acre
or per AUM through `grazingLeaseCents`, binds `pastureFieldId`, and writes `pastureAcres` and
`forageKgHa` onto the field (`:1374-1383`). Its cash settlement intentionally shares the fixed
branch (`lease-engine.ts:44-48`, `:557-562`) because the passed `annualRentCents` is already the
grazing price, so it is distinct at pricing/land state even though the settlement branch is shared.
Landlord-triggered events remain not re-verified.
