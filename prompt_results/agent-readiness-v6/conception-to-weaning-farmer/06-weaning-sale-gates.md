# Stage 6 - Weaning and sale gates

Fixed setup: seed 42, standard ruleset, standard opening scenario, 365-day
horizon. Runtime not re-probed. Evidence class: **source-verified**.

## Verdict

**Fully functional.** A wean follow-up does exist and derives eligibility from persisted age/weight; sale, product sale and processing all pass the same authoritative gate before cash or head moves.

## Evidence matrix

| Gate | Public tool/action | Schema/registration | Handler | Mutation | Scheduler/Night caller | Persisted state/invariants | Observation/alert | Ledger/NAV | Exact source symbol | Class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | `manage_livestock action=wean` | livestock follow-ups | `weanFollowup` | `weanedHead` | - | herd | result gate | - | `tools/livestock/registry-livestock-followups.ts:1461-1548` | source-verified |
| Executed | eligibility | `weanEligibility` | - | age/weight from state/curve | - | - | `WEAN_NOT_READY` | - | `registry-livestock-followups.ts:1495-1512` | source-verified |
| Executed | caller wean args | - | - | `daysSinceBirth`/`weightKg` ignored | - | - | `ignoredArgs` | - | `registry-livestock-followups.ts:1466-1471` | source-verified |
| Effective | premium | `weanedHeadPremiumCents` | - | - | - | `weanedHead` | - | sale premium | `registry-livestock-followups.ts:1532-1544`; `livestock-growth.ts:326+` | source-verified |
| Executed | sale gate | `manage_livestock action=sell` | `livestockSaleGate` | removes head/value | - | herd, movements | gate codes | cash once | `engine/livestock-sale-gate.ts:476+`; `tools/livestock/registry-livestock.ts#sellLivestock` | source-verified |
| Executed | product sale | `sell_product` | `sellLivestockProduct` | inventory | - | lot | gate codes | cash | `tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` | source-verified |
| Executed | processing | `send_to_processing` | processor path | removes head | - | queue | gate codes | payout | `tools/livestock/registry-livestock-depth.ts#manageProcessorQueue` | source-verified |
| Settled | NAV | - | `livestockNavValueCents` | herd bucket | scoring | - | - | NAV once | `engine/zone-observability.ts#livestockNavValueCents` | source-verified |
| Durable | invariants | - | `assertLivestock` | validation | every tick | herd bounds | - | - | `state/invariants-livestock.ts#assertLivestock` | source-verified |

## Trace

- `weanFollowup` takes a head count (default 1), ignores caller age/weight, derives them from the herd or the published growth curve, checks `weanEligibility`, caps at unweaned live head, writes `weanedHead` and returns the premium and sale product (`registry-livestock-followups.ts:1461-1548`).
- `liveWeanedHead` caps at current head and `weanedHeadPremiumCentsFromLot` is consumed proportionally when the lot sells (`engine/livestock-value.ts:287-300`).
- `livestockSaleGate` is the single gate for standstill, quarantine, withdrawal, clinical sickness, deadstock, traceability and certificates; `sellLivestock`, `sellLivestockProduct` and processing call it before cash or head (`livestock-sale-gate.ts:476+`; `livestock-sale-gate.ts:23-30`).

## Findings

None. The wean path is state-derived and every outlet shares the sale gate. The
breeding technician note is CW-07 in stage 2.
