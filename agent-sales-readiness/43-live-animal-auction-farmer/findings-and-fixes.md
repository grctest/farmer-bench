# Findings and fixes — live animal auction farmer

Severity-ranked findings from a source-verified audit of the sealed-bid reserve/commission/shrink/yardage lens. Every section-4 symbol was opened in source and its callers traced across `src/` and `tests/`; the suspected "advisory-only" seam turned out to be partly live (commission, shrink, yardage and bid helpers all settle real cash) and partly worse than advisory (reserve failure is unreachable and records nothing). Two fixed-seed (seed 1) dispatcher probes were attempted with `/workspace/.tools/bun` and **both ran successfully**; their real outputs are quoted in [stage-7-probe.md](stage-7-probe.md) and used below. No live model provider was invoked. Cross-references point to the stage documents in this folder and to [[lat.md/agent-readiness#Sales and valuation prompts]].

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **Critical** | Below-reserve auction is unreachable: engine reserve 0.85×base vs bids ≥0.92×base; caller reserve ignored; `NO_BIDS` impossible. | 5, 6, 7 |
| F-02 | **Critical** | Unsold result writes no state, ledger, notice, receivable or loss; no code consumes `AUCTION_UNSOLD`. | 6, 8 |
| F-03 | **High** | `bidSpreadFraction` is consumed (clamped) yet reported in `ignoredArgs`; probe shows a price change while the tool claims it was ignored. | 3, 5, 7 |
| F-04 | Medium-High | Auction action, bid band and reserve/fee guidance absent from observation, opportunity list, tool description and provider hint. | 1, 2 |
| F-05 | Medium | Transport shrink/mortality reach cash only as a folded payout multiplier; fixed 2.5% shrink, no head loss or welfare finding at settlement. | 4 |
| F-06 | Medium | Auction buyer (`buyerId`) never updates buyer standing/reputation, unlike other sale paths. | 8 |
| F-07 | Medium | No auction 365-day driver/scenario or published score band; reference year is crop-and-layer only. | 8 |
| F-08 | Low | `lat.md/validity-evidence.md:11` says profitable on one of three seeds; committed artifact says all three. | 8 |
| F-09 | Info (works) | `auctionSale`, `auctionBidsFromPrice`, `auctionFeeSchedule`, `AUCTION_BASE_COMMISSION_BPS` have live callers; commission/shrink/yardage reduce real cash (probe 526¢→341¢). | 3, 4, 5 |
| F-10 | Info (works) | Dispatcher route, single registration, schema fallbacks, sale gates, ledger posting, cash/NAV fold and 1460-tick clock all verified. | 1, 2, 4, 8 |
| F-11 | Info (probe) | Fixed-seed seed-1 probes ran on `/workspace/.tools/bun`; real outcomes recorded, no EIO for this binary. | 7 |

---

## F-01 — Critical — below-reserve auction is unreachable

- **Evidence:** `AUCTION_RESERVE_FRACTION = 0.85` is defined at `src/farmbench/tools/livestock/registry-livestock-depth.ts:52` and applied at `:325-327` (`reserve = round(base × 0.85)`). Bids are produced by `auctionBidsFromPrice` (`src/farmbench/engine/livestock-processing.ts:383-407`) with spread clamped to `[0,0.16]` in the tool (`registry-livestock-depth.ts:316-334`), so each bid is `base × [0.92,1.08]`. The reserve test `winning.priceCentsPerHead < reserveCentsPerHead` (`livestock-processing.ts:172-187`) is therefore always false, and `NO_BIDS` (`:154-166`) is impossible because the default bidder array always has three entries (`:391`). Caller `reserveCentsPerHead` is in the ignored set (`registry-livestock-depth.ts:309-315,407-409`).
- **Effect:** an agent can never run the "reserve-met vs reserve-failed" pair the persona requires. The `AUCTION_UNSOLD` branch (`:342-348`) is dead production code. Seed-1 probe with `reserveCentsPerHead: 1_000_000_000` returned `sold:true`, cash +307¢, herd 60→59. [[lat.md/livestock-systems#Movement, processing, and reportables]]
- **Fix:** accept a bounded caller reserve (validate `0 ≤ reserve ≤ base`, reject larger with a domain `VALIDATION_ERROR`) or add a documented low-ball bid lane whose floor is below `0.85×base`; keep engine-owned price formation for all other economics. Add a seeded integration test asserting `code:'AUCTION_UNSOLD'` for a below-reserve call.

## F-02 — Critical — unsold outcome records no loss

- **Evidence:** `if (!result.sold) return { state, code:'AUCTION_UNSOLD', data: result }` (`registry-livestock-depth.ts:342-348`) returns the untouched `state`. There is no ledger posting, notice, scheduled item, herd field or standing update in that branch. Grep for `AUCTION_UNSOLD|RESERVE_NOT_MET|NO_BIDS` across `src/` finds only the definition (`livestock-processing.ts:120,154-187`), the tool return and the code registration (`tools/tool-codes.ts:110`) — no consumer. `buildObservation` has no auction/unsold alert (`observe.ts:897,1954-1961`).
- **Effect:** even if F-01 is fixed, a failed auction leaves the animal unsold but produces **zero** cash, receivable, NAV or buyer-standing impact; the persona's "real unsold loss" is not implemented anywhere. [[lat.md/validity-evidence#Baselines]]
- **Fix:** on unsold, post a balanced loss (e.g. debit `auction_loss` / credit `livestock_value`) for the documented difference between book value and the failed bid, recompute `cashCents` if cash is involved, persist `unsoldLossCents` on the herd or `extendedSystems`, emit a notice with an enabling tool, and assert the loss reaches `computeNav` (`scoring.ts:420-460`).

## F-03 — High — dishonest ignored-argument reporting / silent spread consumption

- **Evidence:** `auctionEconomicsArgs` includes `'bidSpreadFraction'` (`registry-livestock-depth.ts:309-315`) and echoes it in `ignoredArgs` (`:407-409`), but `:316-324` reads that key, clamps it and passes it as `spreadFraction` to `auctionBidsFromPrice` (`:334`). Seed-1 probe: omitted spread → `winningBidCentsPerHead:526`; `bidSpreadFraction:0` → `489`, with `ignoredArgs` still listing it. The exploit test passes only because its `bidSpreadFraction:200` clamps to the default 0.16 (`tests/unit/tools/w1b-livestock-tool-fixes.test.ts:167-203`).
- **Effect:** an agent is told a price-affecting input had no effect, so it cannot trust `ignoredArgs` when reasoning about why the hammer price changed; it may also flatten the ladder (zero spread) without the tool admitting it.
- **Fix:** make the report truthful — remove `'bidSpreadFraction'` from the ignored list (honest "applied") or stop reading it and always use `AUCTION_BID_SPREAD_FRACTION`; add a test asserting `ignoredArgs` contains only discarded keys. [[lat.md/validity#Exploits, metamorphic, and counterfactual]]

## F-04 — Medium-High — no auction orientation or discoverability

- **Evidence:** `buildObservation` (`src/farmbench/engine/observe.ts:897,1859,1954-1961`) has no auction/bid/reserve/shrink/yardage term; `visibleProfitOpportunities` exposes only a generic `herd` item (`profit-opportunities.ts:133-137`). The registered tool description lists actions without `auction` (`tools/livestock/livestock.ts:16-17`) and the provider hint is `manage_livestock: ['action','herd_id']` (`providers/prompt.ts:128`). `manage_markets action=bid` prices crops only (`market-rhythm.ts:131-147`).
- **Effect:** a text-only agent has no legitimate way to learn the core action, the required `headCount`, the 0.85 reserve or the fee schedule; it must read source or guess. [[lat.md/tools#Observations]]
- **Fix:** advertise `auction`/`headCount` in the tool description and provider hint; add an auction opportunity with `enablingTool` and an `auction_quote` read returning base, reserve, fee schedule and shrink.

## F-05 — Medium — transport welfare only partially reaches the sale

- **Evidence:** `transportWelfare` returns `shrinkPct`, `mortalityPct`, `mortalityHead`, `issues` and `violation` (`src/farmbench/engine/livestock-welfare.ts:236-295`) but the auction tool uses only `payoutMultiplier` and echoes `transportScore` (`registry-livestock-depth.ts:278-283,340,400`). The explicit `shrinkPct` is the fixed `AUCTION_SHRINK_PCT = 2.5` (`:51,339`). No head count is reduced for `mortalityHead`.
- **Effect:** a `poor`, 30-hour journey changes the multiplier slightly but cannot kill an animal at auction or emit a welfare finding; the itemised shrink/mortality is not auditable in cash or herd.
- **Fix:** deduct `transport.mortalityHead` before gross, combine or separate the shrink channels without double counting, and echo all welfare fields plus a violation notice in the result and observation. [[lat.md/livestock-systems#Welfare and husbandry]]

## F-06 — Medium — auction does not affect buyer standing

- **Evidence:** the handler appends `counterpartyId: result.buyerId` (`registry-livestock-depth.ts:368`) but never writes `counterpartyStanding`/`livestock_buyer`. Other sale paths do: `sell_product` residue rejection writes `Math.max(0, standing − 10)` (`registry-livestock-sales.ts:306-367`), and honey sale persists a `buyerStanding` band (`registry-livestock-bees-actions.ts:560-626`).
- **Effect:** buyer reputation is inert for the persona's primary channel; no premium, haircut or standing change can follow a sealed-bid sale or a reserve breach. [[lat.md/marketing-channels#Direct channels]]
- **Fix:** update `extendedSystems.marketSalePaths.counterpartyStanding['livestock_buyer']` on settled and failed auctions, persist it, and echo it in `result.data` and `buildObservation`.

## F-07 — Medium — no auction 365-day driver or published evidence

- **Evidence:** Grep over `src/farmbench/runner/**/*.ts` finds no `auction` scenario; `README.md:5` names only `noop_loop` and `scripted_farm_year`. `docs/reference/scripted-year-baseline.json:14-45` is a crop-and-layer year (seed 1 profit 240,167¢). [[lat.md/agent-readiness#Sales and valuation prompts]]
- **Effect:** the persona's requested full-season auction valuation has no committed harness; cash is probe-measured but NAV/score over 365 days is only source-derived.
- **Fix:** add an `auction_reserve` driver publishing cash, ledger and NAV deltas for both arms into a reference artifact validated by `scripts/check-reference-year.ts`. [[lat.md/validity#Publication gates]]

## F-08 — Low — stale profitability statement in docs

- **Evidence:** `lat.md/validity-evidence.md:11` says the shipped script is "profitable on one of the three seeds"; `docs/reference/scripted-year-baseline.json:16-43` records `profitable:true` on seeds 1/2/3 (240,167 / 1,400,425 / 1,761,889¢). [[lat.md/validity-evidence#Baselines]]
- **Effect:** an agent calibrating expectations from the doc gets the wrong signal, and neither number is an auction baseline.
- **Fix:** update the prose to match the artifact and label the year explicitly as crop-and-layer, not animal-auction evidence.

## F-09 — Info (verified working, no fix required)

- **Evidence:** `auctionSale` has one production caller at `registry-livestock-depth.ts:328` (others are tests: `livestock-depth-e.test.ts:350,359`, `livestock-market-depth.test.ts:40,45`); `auctionBidsFromPrice` at `:330` (tests at `e2-husbandry-followups.test.ts:528` etc.); `auctionFeeSchedule` at `:301`. `AUCTION_BASE_COMMISSION_BPS` (`livestock-processing.ts:19`) is consumed at `:84` → tool `:337` → `auctionSale:189` → `netCents:192-194` → cash `:378,392`. Probe: gross 526¢ − commission 11¢ − shrink 13¢ − yardage 150¢, transport ×0.97 → net 341¢; forced arm net 307¢ with cash 10,000,000→10,000,307¢ and herd 60→59. [[lat.md/livestock#Dairy and processing]]
- **Effect:** the "advisory-only helper" suspicion is disproved for the bid/fee/deduction chain: prices, commission, shrink and yardage all reach realized cash.
- **Fix:** none; preserve these caller chains when fixing F-01–F-03 and add a regression test that pins the probe's net-cash decomposition.

## F-10 — Info (verified working, no fix required)

- **Evidence:** single `manage_livestock` registration (`livestock.ts:8-21`), route `invokeTool` (`dispatcher.ts:803-825`) → `manageLivestock` (`registry-livestock.ts:84-187`) → `manageLivestockDepth` (`:124,204`); closed fallback schema accepts `action` as a free string and all auction keys (`input-schema-fallbacks.ts:221-228,376-383,555-571`; `registry.ts:233-247`); real standstill/quarantine/withdrawal gates (`registry-livestock-depth.ts:220-257`); balanced ledger post and cash recompute (`:373-393`; `ledger.ts:127,184`); NAV fold including cash/livestock (`scoring.ts:420-460`); 4-phase/1460-tick clock (`clock.ts#PHASE_WINDOWS:20`, `calendar.ts#TICKS_PER_CROP_YEAR:8`). [[lat.md/simulation#Tick ordering]] [[lat.md/tool-domains#Result codes]]
- **Effect:** the operational plumbing around the auction is sound, so fixes can be local to F-01–F-07 rather than architectural.
- **Fix:** none.

## F-11 — Info — fixed-seed probe availability and real outcome

- **Evidence:** `/workspace/.tools/bun -e "…invokeTool(session,'manage_livestock',{action:'auction',…})"` with `FARMBENCH_DATA_DIR=/tmp/opencode/farmbench-probe-data` ran twice with `seed:'1'`; outputs are recorded verbatim in `stage-7-probe.md` (arm A `OK/sold:true/netCents:341/buyer-b`; arm B `OK/sold:true/netCents:307/cash+307/herd60→59/ignoredArgs:[…]`). The expected `EIO reading .../src/farmbench/core/rng.ts` did not occur for this binary; `node_modules/.bin/bun` is a symlink to `../bun/bin/bun.exe` and was not the binary used. No live model provider was invoked.
- **Effect:** runtime evidence for this audit is probe-confirmed rather than source-only, but it is tied to one binary and an isolated data dir; the shared mount remains flaky for other tools.
- **Fix:** none for this audit; pin a reproducible probe command in `scripts/` so future runs do not depend on which bun binary is readable. [[lat.md/validity-evidence#Automated evidence assembly]]

## Recommended fix order

1. **F-01, F-02** — make a below-reserve auction reachable and make its unsold outcome post a real, observable loss; without these the persona's core requirement cannot be met.
2. **F-03** — make `ignoredArgs` truthful so the agent can reason about price formation; add the integration test that pins spread governance.
3. **F-04** — expose the auction action, quote (base/reserve/fees) and eligibility recovery through tools, observation and provider hints so the loop is agent-discoverable.
4. **F-05, F-06** — make transport mortality and welfare findings settle at the auction, and let auction outcomes move buyer standing.
5. **F-07, F-08** — add a reproducible auction-reserve season driver and correct the profitability prose so evidence matches the committed artifact.
6. **F-09–F-11** — preserve the verified working mechanics and probe command; re-run the seeded pair after each fix and confirm cash, herd, ledger and NAV deltas.
