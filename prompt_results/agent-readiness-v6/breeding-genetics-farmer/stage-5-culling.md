# Stage 5 — Culling

Goal: `manage_livestock action=sell|auction`, `send_to_processing` and processor queues;
verify state-derived cull class/value, genetics premium/discount, standstill, quarantine,
withdrawal, movement certificate, welfare, fees and all-outlet gate parity.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | `sellLivestock`, `sellLivestockProduct`, `marketsToolEntries`, `send_to_processing` |
| Reachable | Pass | live head + gate clearance |
| Executed | Pass (source) | sale paths consume head and post proceeds |
| Effective | Pass (source) | `saleGateForHerd` and `livestockSaleGate` shared by outlets |
| Observable | Pass | refusal codes (`QUARANTINE_BLOCK`, clinical-sick code, withdrawal) |
| Settled/durable | Pass (source) | movement records and receivable/cash settlement |
| Repeatable | Pass | scoped sale only for active tracked ids |

## Trace

- **Cull value:** `cullValueCents` condition factor `0.6 + (conditionScore-1)/4*0.4`;
  auction book value from herd weight/condition
  (`auctionBookValueCentsPerHead`).
- **Genetics premium/discount:** `geneticsBookValueAdjustment` feeds book value; see BG-03
  for its unit-mixing.
- **Gates:** quarantine, standstill (`ARRIVAL_STANDSTILL_DAYS` = 6), withdrawal
  (`withdrawalTicksRemaining`), movement certificate, welfare (`processorDeliveryAcceptance`
  requires welfare ≥ 50), clinical sickness.
- **All-outlet parity:** crop/livestock/specialty paths resolve the same certification and
  food-safety gates (`lat.md/compliance-trade.md#Certifications`).
- **Processor capacity:** persisted slot ledger refuses over-capacity before head is removed.
- **Source symbols:** `livestockSaleGate`, `saleGateForHerd`, `cullValueCents`,
  `defaultCullPriceCentsPerHead`, `arrivalStandstill`.
- **Evidence class:** source-verified.

Verdict: **fully functional (source)** for the shared gates. Runtime: not re-probed.
