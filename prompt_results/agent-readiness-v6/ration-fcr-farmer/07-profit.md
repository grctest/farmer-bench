# 49.7 Profit — not verifiable (economic), technical reconciliation partial

| Element | Registration/handler | Mutation | Night caller | Persisted | Observation | Ledger/NAV | File:symbol | Verdict |
|---|---|---|---|---|---|---|---|---|
| Feed purchases | `order_input`/`buy_input` inputs | cash→inventory at lot value | storage carry in forage/finance Night | inventory lots | consumedComponents value (`feed:1036`) | `postLedgerEntry` balanced (`ledger.ts:147`) | purchases | Settled ✓ |
| Storage/feed loss | forage completion + tick reserve consumption | `consumeInventoryQuantity` (`storage-logistics.ts:864`), reserve draw in tick | forage Night (`forage.ts`), livestock tick | reserves | `reserveCoverageDays` (`reserves.ts:274`) | value removed with quantity | tick | Settled ✓ |
| Treatment cost | minerals/feed copper legs | vet debit | tick copper (`tick:1406`) | treatments/diagnostics | hazard codes | `veterinary`/`cash` posting | `feed:737`, `followups:703` | Settled ✓ |
| Weight/condition→sale | sale outlets (stage 06 list) | head+value removal `removeHeadAndValue` | market Night settlement for receivables | herd/movements | sale response | cash or receivables once per handler read; `computeNav` (`scoring.ts:782`) includes livestock value | `ledger.ts:147 postLedgerEntry` | Settled ✓ source-level |
| Mortality | tick `settleMortality`/`dailyMortality` (`reserves.ts:196`, helpers `:426`) | head/value write-down (`livestock.ts:537-541`) | Night | movements death rows | disposal compounding preview exists | NAV via valueCents | tick | ✓ |

Reconciliation limits (source-verified): there is no persona profit report tool; the agent must join feed response `valueCents`, TMR fuel/wear postings (`inputs.ts:1013-1034`), copper vet postings, tick-consumed reserve value (not directly reported per feed-kg), and sale proceeds. `computeNav`/`assertStateInvariants` (`scoring.ts:782`, `invariants.ts:118`) exist and are the scoring authority, but no authority aggregates "feed cost per kg gain" for the run — Finding RF49-05 observability leg.

Economic verdict: **not demonstrated**. README committed-artifact (`README.md:3,5`): scripted reference seeds 1–3 unprofitable (−23.0M/−27.5M/−16.6M cents) — that driver is crop/layer, not ration persona, so it is not evidence for/against this persona. No fixed-seed ration run was executed (runtime not re-probed, per constraints). Second feeding cycle: same handlers/Night path source-verified repeatable; year boundary: reserves/feedLot persist on herd state read across ticks (no expiry found in handlers read).

Gate: Exposed ✓, Reachable ✓, Executed ✓, Effective ✓, Observable ~ (no FCR/profit read), Settled ✓, Repeatable ~ / Economical **not verifiable**.
