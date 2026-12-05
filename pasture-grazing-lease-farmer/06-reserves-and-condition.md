# Stage 6 — Reserves and condition (81)

| Dimension | Evidence (source-verified) |
|---|---|
| Tool/schema | `graze_paddock`/`rotate_pasture` credit path (`housing.ts:516,633` → `creditGrazedIntake` `engine/housing.ts:482-503`: feedReserveKg += intake, value += intake×`NOMINAL_FEED_VALUE_CENTS_PER_KG`) |
| Field path | `pastureFeedKgPerHead` from `pastureIntake` feeds `herdSufficiency` in the same tick (`livestock-tick.ts:1260-1267`, helpers `:235+`) — separate from reserve stock |
| Reserve allocation | `allocateSequentialShares`/`reserveCoverageDays` (`livestock-reserves.ts:274-293,528,678`) consume feedReserveKg in tick sufficiency — paddock-grazed kg **does** reach condition/milk outcomes via reserve, field pasture reaches it via per-tick intake. No double-debit of the same kg found (disjoint fields vs paddocks), but the same herd can stack both credits in one day from two disjoint stocks — legitimate only if both stocks really exist (see F-GRAZE-2 free paddocks) |
| Winter fallback | outside growing season, stored ration replaces baseline need and tops up from inventory (`livestock-tick.ts:1301-1355`) — pastureIntake still runs first and its kg offsets the top-up shortfall calc (`:1321-1325`) ✔ no double count there |
| Condition/mortality | sufficiency → conditionScore + overstocking penalty (stage 5) + disease/hazard terms in tick |
| Observation | herd status reserve fields; paddock readout parasite/rest (stage 1) |
| Ledger/NAV | reserve value is a state quantity (not ledger-posted); winter top-up posts cost cents (`winterTopUpCents`) |
| File:symbol | `engine/housing.ts#creditGrazedIntake`; `engine/livestock-reserves.ts#reserveCoverageDays/#allocateSequentialShares`; `engine/livestock-tick.ts#advanceHerdForTick` (pasture block `:1260-1355`) |
| Verdict | Mechanically functional **given** a stocked paddock/field — but the paddock stocking path is the stage-3 deadlock/mint, so in practice only the field-pasture leg is reachable honestly. Reserve crediting itself is not double-counted in source. |
