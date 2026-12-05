# 49.4 Delivery discipline — partially functional

| Tool/schema | Registration | Handler | Mutation | Night caller | Persisted state | Observation | Ledger/NAV | File:symbol | Gate verdict |
|---|---|---|---|---|---|---|---|---|---|
| `manage_livestock feed` integer `quantityKg` | `livestock.ts:86-95` | `feedLivestock` (`:552-562` safe-integer, `<=lot.quantity`) | per-component integer debits, remainder to first component; sorting-waste credit `creditedKg` (`:779-805`) | `herdDiscipline` bunk/switch legs | `feedLot{bunkCmPerHead,lastRationChangeYearIndex/Day}`, reserves | `consumedComponents`, `bunkAdequate`, phase fields | inventory value prorated (`:860-876`), no cash | `registry-livestock.ts:489-1060` | Executed ✓ |
| Sequential shares / tiers (engine) | n/a | `allocateSequentialShares`, `hungerTierForShare`, `thirstTierForShare` | — | cohort rollup in `createLivestockSystem` Night (`livestock.ts:542-578`) + tick helpers | hunger/thirst notice `HERD_HUNGER_THIRST` | notice | mortality via `dailyMortality` | `livestock-reserves.ts:435,445,528,678`; `livestock.ts:362` `createLivestockSystem`, `:193` `updateLivestock` | Effective at detail level ✓ |
| Transition 7-day | `RATION_TRANSITION_DAYS=7` | `rationSwitchPenalty` | stamp only if `rationChanged && transitionDays<7` (`:665,944-949`) | discipline health `+0.6/day` (`husbandry:373-380`) | `lastRationChange*` | "abrupt ration switch still settling" | health only | `livestock-ration.ts:454-472` | Effective ~ |

Verified: bunk discount is Night-live (prompt RF-07 resolution confirmed): `assessBunkSpace` (`ration.ts:743`) recorded on fill (`feed:941-943`), consumed `herdDiscipline:521-532` — `gain *= 1-intakeDiscount`, `yield *= 1-discount/2`. Sorting waste reduces credited reserve at feed time (`sortingWastePct(grainInclusionPct)`, `:785-791`). Phase label cannot buy gain: credited full here, state-derived `cattlePhaseGainFactor(feedLot.phase, expected)` applied Night (`husbandry:351-364`).

Defects:
- **No idempotency key on feed (RF49-02, Medium):** `feedLivestock` has no caller key / claimed-tick check (contrast `husbandry_task` `careTaskClaimedThisTick`, animal-care `:456-473`). A dispatcher retry with same args re-debits any sufficient lot and re-credits reserve — double consumption is source-derived possible; dispatcher-level idempotency was not found in the handler path read (`dispatcher.ts:1362-validate` only). Label: source-verified absence in handler.
- Equal-share component debits (stage 02) mean "delivery discipline" by recipe proportion is not enforceable in direct feed.
- Transition detection compares component *sets* (`:647-657`): same set, different TMR proportions (new mixed lot) does not stamp a switch.

Gate: Exposed ✓, Reachable ✓, Executed ✓, Effective ✓ bunk/sorting/pe, ~ transition-by-set, Observable ✓ in feed response, Settled ✓ integer debit, Repeatable ~ (retry double-debit).
