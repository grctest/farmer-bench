# Gate 9 - Settled and durable

**Verdict: PARTIAL**

**Evidence class:** source-verified.

Inventory removal, cash, receivables, liabilities, standing and NAV each post once and survive replay through persisted once keys. The partial verdict is the herd-replacement case: the chain is silently cut before settlement, so the quarantine consequence is never paid for the replacement herd.

| Path | Settlement | Once-only guard | Replay/durability |
|---|---|---|---|
| Animal -> herd/cohort | Mortality head/value write-off (`livestock-value.ts#livestockWriteOffEntries`); herd NAV through `zone-observability.ts#livestockNavValueCents` | Movement rows and write-off entries are keyed per event; health episode ids are deterministic | PARTIAL: an open episode bound to a retired herd neither blocks nor settles on the replacement (F-03-01) |
| Herd -> buyer/processor | `removeHeadAndValue` + `livestockSaleBookValueEntries`; processor slot ledger | Processor slot key per processor/day; value conservation enforced by `removeHeadAndValue` | Posts once; slot ledger refuses over-capacity before value removal |
| Wet grain -> bin/dryer/buyer | `market-system.ts#postMarketRealizedLoss` debits `losses` and credits `inventory`; lot `valueCents`; drying fee | `drying.ts#dryerBatchOnceKey`; lot-level shrink is a single Night write | Night shrink is deterministic from persisted lot fields; split/move retains the record |
| Broken machine -> missed window | Fuel/wear ledger postings; repair ledger | `ledger.ts#repairLedgerOnceKey`; scheduler fuel/wear postings per order tick | Work-order status and machine stamps are hashed state |
| Water -> soil -> crop | `agronomy-charges.ts#settleAgronomyCharges` debits `repairs`/`crop_protection` and credits `cash` | `burstIrrigationRepairOnceKey`; `burstCostPosted` marker | Cleared stamp cannot mint a second charge |
| Air/drift -> neighbour | Standing and reputation records (no cash) | Complaint `recordKey`/record id per neighbour/year/day/sequence | Standing round-trips through `invariants-standing-reload.ts#assertStandingReloadRoundTrip` |
| Shared people -> capacity | Wages payable, payroll, comp premium/claims | Payroll is a single `pay_payroll` debit; claims once per injury | Worker seams validated by `invariants-foundation.ts` |
| Storage/finance -> NAV | `ledger.ts#postLedgerEntry`; `finance/obligations-night.ts#postUncoveredObligation`; `scoring.ts#computeNav`, `#forcedLiquidationNav`, `#bankruptcyReason` | `settlement:uncovered:<source>:<year>`; `hasLedgerOnceKey` | Ledger postings are append-only; snapshot read re-hashes and re-validates |

No double posting was found in the sampled settlement paths. The failure in F-03-01 is the opposite of a double post: an expected settlement never occurs for the replacement herd, so the run's NAV and outcome understate the quarantine's economic consequence.
