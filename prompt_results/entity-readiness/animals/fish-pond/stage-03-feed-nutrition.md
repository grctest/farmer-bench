# Stage 3 — Feed and nutrition

**Verdict: Mostly functional.** Source-verified; runtime not re-probed. No current finding.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Feed 100¢/fingerling drives 1.5 lb gain over 120 days | `animal-enterprises.ts:47/:48` | source-verified |
| Feed purchase/application mutates pond state, charged once | `animal-enterprises.ts:727` | source-verified |
| Overfeed degrades water (`+0.2` shortage, `−3` health) | `animal-enterprises.ts:508-519` | source-verified |
| Feed quality reaches weight at harvest | `animal-enterprises.ts:819-838` | source-verified |

## Full trace

- **Public tool/schema:** `stock_fish_pond` (feed charge); `care_for_fish_pond`/ration levers.
- **Registration/availability:** pond tools require stocked pond + inventory.
- **Handler:** `stockFishPond` charges `FINGERLING_COST_CENTS + FISH_FEED_CENTS_PER_FINGERLING` (`:727`); ration `plan`/`over`/`under` mutates health/shortage (`:501-519`).
- **Engine mutation:** pond `ration`, health, growth; nightly growth factor `growthDays/FISH_GROWTH_DAYS` (`:819`).
- **Scheduler/Night:** nightly via `advanceAquacultureNight` (`runTick`).
- **Persisted state/invariants:** ration/health/growth; `state/invariants.ts:104`.
- **Observation/alert:** growth-days-remaining and ration notices in `buildObservation`.
- **Ledger/NAV:** feed cost once; harvested fish value in NAV.
- **Exact symbols:** `FISH_FEED_CENTS_PER_FINGERLING` `animal-enterprises.ts:47`; `FISH_GROWTH_DAYS` `:48`.
- **Evidence class:** source-verified; no runtime probe.

## §3 checks

Feed cost charged once and reconciles (pass). Feed quality reaches weight at harvest (pass). Overfeed/underfeed degrade state (pass). A feed action changing cash but not weight would be High; it does change weight at source.
