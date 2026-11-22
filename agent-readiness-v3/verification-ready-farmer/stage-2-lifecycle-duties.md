# Stage 2 — Lifecycle duties

**Intended behavior.** Lifecycle chains should enumerate an agent's duties with operator-minute costs, stage their season windows, and issue notices so a verification-ready agent knows what an inspector will sample and when. Design intent is in `lat.md/enterprise-economics.md#Chains and sale paths` and `lat.md/compliance-trade.md#Chain audit and verification`; the registry and notice helpers are `src/farmbench/engine/lifecycle-chains.ts#allDuties`, `#chainTimeCostMinutes`, `#chainSeasonStage`, and `#lifecycleChainNotices`.

## What works now

- Four chains and 25 duties are defined: `crop-season` (7 duties, 600 min), `dairy-day` (4, 185 min), `apiary-season` (4, 195 min), `livestock-herd` (10, 765 min) — 1,745 operator-minutes total (`src/farmbench/engine/lifecycle-chains.ts:99-365`, `LIFECYCLE_CHAINS:360`, `allDuties:368`, `chainTimeCostMinutes:411`). A seed-1 import probe printed exactly those counts.
- `chainSeasonStage` correctly classifies a day as `dormant`/`open`/`closing`/`closed` for both normal and wrap-around windows (`src/farmbench/engine/lifecycle-chains.ts:33-55`).
- Night notices are real state mutations: `lifecycleChainNotices` emits one `CHAIN_WINDOW_OPEN` and one `CHAIN_WINDOW_CLOSING` per chain per year, deduplicated by year/chain/stage id (`src/farmbench/engine/lifecycle-chains.ts:62-89`). The event tick calls it with existing notice ids (`src/farmbench/engine/events.ts:172`).
- Seed-1 probe advanced to day 62 and found `CHAIN_WINDOW_OPEN` notices for all four chains (dairy and livestock from day 1, apiary from day 45, crop from day 60) persisted in `state.notices`.
- Every duty names at least one public tool; `dutiesWithoutTools(listTools())` is empty by construction because the duty tables were written against registered names (`src/farmbench/engine/lifecycle-chains.ts:376-408`).

## What is broken or missing now

- **VRF-6 (Medium): the duty list and its costs are not reachable from the tool surface.** `allDuties`, `chainTimeCostMinutes`, `walkChain`, and `dutiesWithoutTools` have no tool caller; the only production consumer of `allDuties` is `careDutyCoverage` (`src/farmbench/engine/care.ts:361`). An agent must read source to know that `harvest` is 180 minutes or that the crop chain spans days 60–330.
- **VRF-7 (Medium): notices are only emitted on the exact open/closing day, and never become deadlines.** `lifecycleChainNotices` returns `[]` outside night and only for `stage === 'open' || stage === 'closing'` (`src/farmbench/engine/lifecycle-chains.ts:71-76`). `buildObservation` does not project chain windows into `deadlines` (`src/farmbench/engine/observe.ts:1605-1770`), so an agent that sleeps past day 60 gets no forward-looking obligation.
- **VRF-3 (High): doing a duty does not close its audit row.** Duty completion and chain-audit evidence are separate seams; only apiary harvest and livestock follow-up handlers call `recordChainAudit`. Crop duties have no writer (see stage 3).
- Duty costs are metadata only: nothing books the 1,745 minutes against owner hours or fatigue, so "operator-minute cost" does not currently constrain or price the season.

## Exact fixes

1. Expose `get_lifecycle_duties` (phase `*`, read-only) built on `allDuties()` / `chainTimeCostMinutes` / `chainSeasonStage`; include `seasonStartDay`, `seasonEndDay`, `timeCostMinutes`, `toolNames`, and `consequence` per duty.
2. In `buildObservation.namedDeadlines`, push a `chain_window` deadline at `seasonStartDay` and `seasonEndDay` for each active chain with `enablingTool` set to the first duty tool.
3. Have the work-order completion path auto-write a `recordChainAudit` row for the matching crop duty (ties to VRF-3 and VRF-4), so a completed duty changes the audit posture instead of only the crop state.
4. If duty minutes are meant to be an economic constraint, add a published owner-hour charge in the completion handler; otherwise document them explicitly as advisory metadata in the tool description.
