# Stage 10 — Resale, auction and NAV

**Stage verdict: Partially functional** — resale/auction/NAV settlement is live, single-posted and condition-driven, but a used purchase mints machinery NAV ~59% below the cash paid (CH8-USED-NAV, Medium).

Persona: seed `ch8-audit-seed-2026` (recorded, not executed), `standard`, 365-day horizon. Evidence class: **source-verified**; runtime behavior not re-probed.

## Evidence matrix

| Gate | Result | Evidence (file:symbol / lines) | Class |
|---|---|---|---|
| `resaleValueAtCondition` live caller of sell | Pass | `engine/machinery.ts#resaleValueAtCondition` 506–518 → `#realisticResaleValueCents` 580–595 → `#machineSaleQuoteCents` 1905–1910 → `tools/registry/machinery.ts#sell_machine` 1522 | source-verified |
| `auctionRealisedGrossCents` live caller | Pass | `engine/machinery.ts#auctionRealisedGrossCents` 1954–2010 → `tools/registry/machinery-auction.ts:214–229`, reserve gate `#auctionHammerWithReserve` 2033–2050 | source-verified |
| Fees/reserve from source truth, not caller price | Pass | `sell_machine` ignores caller price keys (`IGNORED_SELL_MACHINE_PRICE_KEYS` 1468), uses `auctionSettlement(grossCents)`; auction uses `bookCents = fullConditionValueCents(machine)` (machinery-auction.ts:213) and engine reserve; failed-sale fee once (234–270) | source-verified |
| Cash/receivables/NAV post once | Pass | `sell_machine` balanced cash/equipment/gain/loss entries 1531–1578 → `sellMachine(..., cashAlreadyPosted: true)` 1580; `scoring.ts#collectRawSums` machinery from `resaleValueCents` 780–783; `#scoreFarmRun` 1291 | source-verified |
| Worn/grounded header fetches less | Pass | `resaleValueAtCondition` scales by `condition/100`; `auctionRealisedGrossCents` multiplies condition × hours × age × noise; grounded condition 40 still prices >0 but below a maintained header, and repair restores the basis through `withRecomputedResale` | source-verified |
| Removed from inventory/fleet on sale | Pass | `sellMachine(posted, machineId, ...)` removes the fleet record; `closeMachineAuctionListings` 1584; a second `sell_machine` returns `UNKNOWN_MACHINE` (1475) | source-verified |
| `scoreFarmRun` counts disposal | Pass | NAV machinery bucket is the sum of remaining machines' resale; sale removes the machine and posts gain/loss to `other_income`/`equipment_disposal_loss` — no phantom asset in terminal scoring | source-verified |
| Opening 700,000c anchor vs persisted quote | Pass | `scenario.ts` 587–639: full basis = anchor/condition, persisted resale = engine same-day quote, invariant ≤ anchor (GH-04 resolved) | source-verified |
| Value faithful to purchase price | **Partial (Medium)** | Used header 1,155,000c paid → 478,500c machinery NAV (CH8-USED-NAV) | source-verified |

## End-to-end trace

1. **Public tool / schema.** `sell_machine` (machineId; ignores price labels), `list_machine_auction`/`settle_machine_auction` (reserve, listing), and `tools/registry/quotes.ts` read-only quote entries. **Class:** source-verified.
2. **Registration / availability.** `machineryToolEntries` spreads `auctionToolEntries` and `repairToolEntries` (machinery.ts 1607–1608); phase M/A/E; single registration each. **Class:** source-verified.
3. **Handler.** `sell_machine.invoke` checks leased/lien/in-use gates (1478–1519), computes engine gross and `auctionSettlement`, posts balanced entries, removes the machine, closes listings; auction handler computes engine gross from the stable basis, gates reserve and posts the failed-sale fee at most once. **Class:** source-verified.
4. **Engine mutation.** `equipment-acquisition.ts#sellMachine` removes the fleet record; `auctionSettlement` applies `AUCTION_COMMISSION_RATE` 3% and `AUCTION_TRANSPORT_CENTS` 15,000c to the engine gross. **Class:** source-verified.
5. **Scheduler / Night caller.** Night repossession `repossessExpiredLeases` (machinery-system.ts 1618–1656) removes leased kit at expiry; auction settlement is called by the auction tool, not deferred to Night. **Class:** source-verified.
6. **Invariants.** `state/invariants.ts` rejects duplicate machine ids, non-finite resale, and a laid-up machine pointing at an unknown/sold structure (792–803); dispatcher post-invoke invariants at 1620. **Class:** source-verified.
7. **Observation / alert.** Result discloses `grossCents`, `commissionCents`, `transportCents`, `proceedsCents`, `bookValueCents`, `conditionAppliedCents`, `ignoredArgs`; `observe-views.ts:1894` publishes `realisticResaleValueCents` as the machine quote. **Class:** source-verified.
8. **Ledger / NAV.** One balanced posting per sale; `finance.cashCents` derived from the ledger; terminal NAV via `scoreFarmRun` uses remaining machine resale at holding mark and forced-liquidation mark. **Class:** source-verified.

## Resolved since prior audit

- **GH-04 (opening NAV anchor exceeds the immediate sale quote)**: resolved — `scenario.ts` stamps the opening fleet through `withRecomputedResale`, making the persisted resale the engine's same-day cash quote.
- The prior "resale/auction/NAV" stage was Partially functional for the used-NAV reason; this re-audit confirms the sale/auction machinery itself is sound and keeps only the value-fidelity finding.

## Findings

- **CH8-USED-NAV** (Medium, Open) — see `findings-and-fixes.md` for the 478,500c arithmetic and the exact fix/regressions.

## Verdict rationale

Exposed, reachable, executed, effective, observable, settled/durable all pass; the economic-fidelity gate is partial at acquisition. Partially functional. No runtime probe performed, so no realized price or profit is claimed.

Back to the [pack index](README.md).
