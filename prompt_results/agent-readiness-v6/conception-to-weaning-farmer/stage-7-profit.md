# Stage 7 — Profit

Target run context: seed `1`, ruleset `realism_v1`, opening scenario
`buildStartingState`, horizon 365 days / 1,460 ticks. Evidence class:
**source-verified**; no runtime probe, so no profitability claim is made.

## Scope

Compare managed versus neglected reproduction under the same fixed seed
through service/assist/neonatal costs, surviving head, growth, sale receipts,
herd NAV, and forced-liquidation value. Verify a second reproductive cycle
where the horizon permits, cohort/individual consistency, year-boundary births,
invariants, and terminal settlement without assuming profitability.

## Evidence matrix

| Requirement | Public tool/action | Handler / engine | Persisted state | NAV / settlement | Evidence |
|---|---|---|---|---|---|
| Service costs | `manage_livestock action=breed` (AI), `schedule_sync_protocol` | `breedLivestock`; `scheduleSyncProtocol` | `ledger`, `finance.cashCents` | debit `veterinary` / credit `cash`: semen 1500/3500/6000c; sync 26000/32000/38000c | source-verified |
| Assist costs | `manage_livestock action=assist_birth` | `assistBirthLivestock` | `ledger`, `finance.cashCents` | debit `veterinary` / credit `cash`: jack 3000 / vet 12000 / section 35000c | source-verified |
| Neonatal costs | `manage_livestock action=minerals\|microclimate\|shelter`; `give_colostrum` | `mineralsFollowup`, `shelterFollowup`, `giveColostrum` | `herd.minerals`, `herd.shelterKind`, `herd.colostrum`; ledger | shelter 8000/22000/60000c; mineral dose depends on product; colostrum uses the birth reserve (no extra cash) | source-verified |
| Surviving head | `get_herd_status.head`, `get_observation` | `advanceHerdGestation`, `settleMortality` (`dailyMortality` + `colostrumMortalityInputs`) | `herd.head`, `tickMortalityDebt`, death movements | head × value writes down via `removeHeadAndValue`; `assertStateInvariants` | source-verified |
| Growth | `growth_curve`, weaned sale gate | `weightAtAgeKg`, `weanEligibility`, `weanFollowup` | `herd.weanedHead`; lot `weanedPremiumCents` | weaned premium 5000c/beef head | source-verified; path broken by F-01 |
| Sale receipts | `sell_product`, `send_to_processing`, `manage_livestock action=sell` | `sellLivestockProduct`, `markets` inline, `sellLivestock` | `ledger` cash + inventory | engine price authority; proceeds `proceedsAccountId`; book value removed once | source-verified |
| Herd NAV | `get_observation` `environmentalQuality` / `nav` | `livestockNavValueCents`; `environmentalQualityBreakdown` | `herd.valueCents` vs opening | `livestock` bucket = sum `herd.valueCents`; `weanedHeadPremium` bucket = `totalWeanedHeadPremiumCents` (herd + lots); `herdConditionCents` adds live-vs-book delta | source-verified |
| Forced liquidation | `scoreFarmRun` terminal basis | `forcedLiquidationBreakdown` | — | forced haircuts applied to livestock + weaned premium; terminal payout via `terminalSettlementPosting` | source-verified |
| Second cycle | `manage_livestock action=breed` again after calving | `breedLivestock` `rebreedingStatus` | `breeding` | — | source-verified; cow needs 283+180 = 463 days per cycle → no second cycle in 365 days |
| Cohort/individual consistency | `get_herd_status detail=individual` | `advanceHerdDetail` | `individuals[]`, cohorts, `weanedHead` | newborn `AnimalState` age 0; but aggregate `weanedHead` is herd-level (not per-calf) | source-verified |
| Year-boundary births | `advanceHerdGestation` (day 365→1) | `daysBred` persists | `breeding`; `state.scheduled` `dueYearIndex` | `resetColostrumForYear` clears newborn counts; `breeding` survives | source-verified |
| Invariants | every validated tick | `assertStateInvariants` → `assertLivestock` | `herd.feed/water/productUnits`, `healthPct`, `conditionScore`, `colostrum`, `newbornHead` (≥0) | runs in `tick.ts` and dispatcher; `weanedHead` itself not validated (F-10) | source-verified |
| Terminal settlement | `scoreFarmRun` | `terminalSettlementPosting` only on forced basis | — | profit = terminal total − opening total | source-verified |

## Source-derived economics (no runtime claim)

- AI standard: 0.68 baseline conception × heat factor × tank factor × THI;
  premium 0.75; natural service 0.68 × 0.6 (heat `none`) = 0.408.
- Cost ladder: AI semen 1500/3500/6000c; assist 3000/12000/35000c; sync
  26000–38000c.
- Weaned premium: beef `250 kg × 20c` = 5000c/head; dairy 3600c; sheep 500c;
  piglet 140c.
- **Bovine horizon arithmetic:** fresh breeding on day 1 → calving day ~283 →
  weaning floor 180 days later → day ~463 > 365. A freshly bred cow cannot
  reach weaned head inside the season. A pre-bred purchase (`buy_livestock`
  `daysBred`) can compress the gestation leg, and sheep
  (`147 + 90 = 237`) and swine (`114 + 21 = 135`) can fit a full cycle.
- Manure/genetics/feed costs and milk/other enterprise revenue were not
  modelled; no profitability conclusion is asserted.

## Technical vs economic result

- **Technical support:** the managed-vs-neglected comparison is *mechanically
  wired* (dystocia rolls, colostrum mortality and weaned premium all consume
  persisted state), but the weaning gate is blocked for the ordinary purchased
  cow herd (F-01), so the managed arm cannot realise the weaned premium.
- **Economic result:** not established. Do not infer profitability from seed 1
  or the generic reference year.

## Functional gates

| Gate | Result |
|---|---|
| Exposed | yes, with the weaning gaps from stage 6 |
| Reachable | partial — breeding through neonatal is reachable; weaning is not for a standard herd |
| Executed | yes (source) for all Night/ledger paths |
| Effective | yes for head/mortality/NAV; broken for weaned premium |
| Observable and recoverable | partial — due/colostrum alerts; no wean/assist alert |
| Settled and durable | yes — ledger posts once, NAV reconciles, invariants run, snapshots survive |
| Repeatable and economical | not demonstrated; cow horizon arithmetic prevents a fresh second cycle |
