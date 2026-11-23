# Findings and fixes — machine-age-condition farmer

Severity-ranked findings from a source-verified audit of the age/condition resale loop. Every section-4 symbol was opened in source and its callers traced across `src/` and `tests/`; dispatcher registration, schema fallbacks, ledger settlement and NAV aggregation were checked separately. One fixed-seed (`--seed 1`) probe was attempted and succeeded (a no-op dispatcher loop); it exercised no machine tool, so mechanic-level findings rest on caller traces plus `docs/reference/scripted-year-baseline.json`. No live model provider was used. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **Info (works)** | Age/hours depreciation is live: `machineAgeYears` + `AUCTION_AGE_DEPRECIATION_PER_YEAR` lower engine-derived auction gross, settle to cash, and caller prices are rejected. | 2, 3, 7 |
| F-02 | High | `buildObservation` and all tools hide engine-hours-derived age, condition-scaled resale and the full-condition basis; no valuation tool exists. | 1, 4 |
| F-03 | High | `sell_machine` ignores the age/hours helpers and uses a separate `resale × condition × 0.75` quote, so the primary resale action never realises age depreciation. | 3, 7 |
| F-04 | Medium-High | Both sale paths double-count condition: `sell_machine` squares it and the auction's `bookCents` fallback re-applies it to already-scaled opening-fleet resale. | 3, 7 |
| F-05 | Medium-High | Repair reaches NAV but cannot compound it on the dealer path (gain and cost share the same basis); only the gated half-price yard branch is accretive. | 5, 6 |
| F-06 | Medium-High | No committed driver or scenario exercises the age-aware auction; only unit tests call `settle_machine_auction`. | 3, 8 |
| F-07 | Medium | `src/farmbench/engine/validity.ts` does not exist; no validity or calibration band gates provisional age depreciation or used-condition valuation. | 2, 8 |
| F-08 | Medium | Machine sales skip buyer-standing and collateral channels; documented `lienSaleGuard` is called only by grain tools (and is itself a no-op). | 7 |
| F-09 | Medium | Dead acquisition helpers accept a caller-supplied sale price and mutate `finance.cashCents` directly, despite a file header claiming tool consumers. | 7 |
| F-10 | Low | `machineAgeYears` floors at 1000 h; used machines start at 2000 h, so age may not move within one 365-day year and no artifact reports hours. | 2, 8 |
| F-11 | Low | Stale evidence prose: `validity-evidence.md:11` says one of three seeds profitable; the committed artifact marks all three profitable. | 8 |
| F-12 | Info | Single seed-1 noop probe succeeded (1460 steps, NAV 19,359,296); EIO not reproduced, but no machine tool was exercised and no second probe was run. | 8 |

---

## F-01 — Info (verified working, no fix required) — age/hours depreciation is live at auction settlement

- **Evidence:** `machineAgeYears` (`src/farmbench/engine/machinery.ts:901-907`) and `AUCTION_AGE_DEPRECIATION_PER_YEAR = 0.04` (`:892`) each have exactly one caller: `auctionRealisedGrossCents` at `machinery.ts:957-960`. That function is called by `settle_machine_auction` (`src/farmbench/tools/registry/machinery-auction.ts:157-165`), which routes the engine-derived gross through `auctionMeetsReserve` (`:166-189`) and `auctionSettlement` (`:191-192`), posts cash/equipment/gain/loss (`:199-246`), records `realisedPriceCents` (`:247-252`) and removes the machine (`:254-262`). Neither tool accepts a caller price; the reserve only filters the quote. Both live via `registry/machinery.ts:581-582` and `src/farmbench/tools/registry.ts:162`. [[lat.md/machinery-labor#Acquisition and auctions]] [[lat.md/tool-domains#Schema fallbacks]]
- **Effect:** an old, high-hour machine realises less cash, and the machinery NAV bucket drops when it is removed (`src/farmbench/engine/scoring.ts:339-342`). Caller-supplied prices cannot mint cash through these tools.
- **Fix:** none for this path. Preserve the single-source pricer when addressing F-03/F-04 so this live chain is not regressed.

## F-02 — High — valuation basis is invisible to the agent

- **Evidence:** `Observation.infrastructure.machines` declares only `machineId`, `coldStartRiskPct`, `laidUp`, `freezing`, `mudWorkHours` (`src/farmbench/engine/observe.ts:695-703`), and `buildObservation` emits exactly those (`:1054-1063`, attached at `:2040`). `get_machinery_status` adds `condition`/`engineHours` (`src/farmbench/tools/registry/machinery.ts:209-252`) but never `fullConditionValueCents` or `resaleValueCents`; grep over `src/farmbench/tools/` finds the latter only in internal math (`registry/machinery.ts:404-411,500`; `registry/finance.ts:687-696`). No `get_machine_valuation`/appraisal tool exists. [[lat.md/tools#Observations]]
- **Effect:** the agent cannot see the stable basis or current resale value before deciding to repair or sell, so "recheck full-condition value" is impossible through the public surface; it can only infer value from a repair quote or a post-sale result.
- **Fix:** add `engineHours`, `condition`, `resaleValueCents`, `fullConditionValueCents`, `estimatedAgeYears` and `hoursUntilService` to `observe.ts:695-703,1054-1063` and `registry/machinery.ts:209-252`; add a read-only `get_machine_valuation` tool with a `machineId` key in `input-schema-fallbacks.json`.

## F-03 — High — the direct sale tool never sees age depreciation

- **Evidence:** `sell_machine` computes `grossCents = round(machine.resaleValueCents × (machine.condition/100) × 0.75)` (`src/farmbench/tools/registry/machinery.ts:499-501`), nets it via `auctionSettlement` (`:504`), posts (`:512-559`) and removes the machine (`:560-568`). Its import list (`:18-33`) includes neither `machineAgeYears` nor `AUCTION_AGE_DEPRECIATION_PER_YEAR`. The `cash_out` driver uses this tool (`src/farmbench/runner/lifecycle-drivers.ts:985-997`).
- **Effect:** a 4000-hour used machine and a 0-hour machine at the same condition realise the same price in the most obvious sale action; the persona's hours→age edge is absent from the primary path.
- **Fix:** route `sell_machine` through the same engine pricer as `settle_machine_auction` (optionally noise-free), passing `machine.engineHours` so hours/age factors apply; add a `dry_run` preview returning the quote before mutation.

## F-04 — Medium-High — condition is applied twice in both sale quotes

- **Evidence:** `resaleValueCents` is already `fullConditionValueCents × condition/100` (`src/farmbench/engine/machinery.ts:243-255`), yet `sell_machine` multiplies it by `condition/100` again (`registry/machinery.ts:499-501`). In the auction, `settle_machine_auction` sets `bookCents = machine.purchaseCostCents ?? machine.resaleValueCents` (`machinery-auction.ts:156`) and `auctionRealisedGrossCents` multiplies `bookCents` by `conditionFactor = condition/100` (`machinery.ts:955,974`); opening-fleet machines have no `purchaseCostCents` (`src/farmbench/engine/scenario.ts:355-378`), so the fallback is the already-scaled resale value.
- **Effect:** a condition-58 opening machine's auction gross is proportional to `0.58²` rather than `0.58`, systematically underpricing starting fleet assets and making repair recovery look different from the documented `book × condition × hours × age` model in [[lat.md/machinery-labor#Acquisition and auctions]].
- **Fix:** pass `fullConditionValueCents(machine)` as `bookCents` (`machinery-auction.ts:156`), stamp `purchaseCostCents` on opening-fleet machines (`scenario.ts:355-378`), and delete the extra `condition/100` factor in `sell_machine`.

## F-05 — Medium-High — repair mutates NAV but cannot compound it on the dealer path

- **Evidence:** `repair_machine` (`src/farmbench/tools/registry/machinery-repair.ts:30-274`) calls `repairMachine` (`machinery.ts:216-230`) which writes `resaleValueCents = resaleValueAtCondition(...)` (`:243-255`); `collectRawSums` machinery bucket is `sum(machine.resaleValueCents)` (`src/farmbench/engine/scoring.ts:339-342`, one caller `navCore` at `:468-474`). Cost is `repairQuoteCents(fullConditionValueCents(machine), appliedGain, express) = B×gain/100` (`registry/machinery-repair.ts:174-178`; `machinery.ts:525-537`). The yard branch halves the cash quote but adds a spare-parts lot and a 0.5 skill floor (`:105-153,181-184`). [[lat.md/machinery-labor#Machinery wear]]
- **Effect:** dealer repair is holding-NAV-neutral (asset +`B×gain/100`, cash −same) and express repair is negative; the persona's "recover repair spend in NAV" edge is structurally absent. Yard repair can be accretive but needs inventory and crew the observation does not advertise. The machine is also `outOfService` until `readyTick` (`registry/machinery-repair.ts:205-209`).
- **Fix:** price repair from hours/catalog parts rather than the same basis as the gain, or add a documented condition premium on resale; return `valueGainCents`/`netNavCents` in the tool response (`:259-272`) and add a seed-1 yard-vs-dealer NAV counterfactual.

## F-06 — Medium-High — no committed run exercises the age-aware auction

- **Evidence:** grep over `src/farmbench/runner/` finds no `list_machine_auction`/`settle_machine_auction` call; the only end-to-end callers are `tests/unit/engine/machinery-configuration-uptime.test.ts:832-863` and inventory registry tests (`tests/unit/tools/registry-inventory.test.ts:264,345,409`). `docs/reference/scripted-year-baseline.json:14-45` has no machine-sale field and reports one harvested crop lot per seed. [[lat.md/runner-scripts#Lifecycle drivers]] [[lat.md/validity-evidence#Baselines]]
- **Effect:** although the tools are live (F-01), there is no fixed-seed evidence that age depreciation moves cash or NAV in a season; the profitable artifact cannot be attributed to the persona's strategy.
- **Fix:** add a `machine_age_resale` lifecycle driver and scenario family that buys used, logs hours, repairs and settles an auction on seed 1, publishing hammer/age factors and machinery NAV in the reference artifact.

## F-07 — Medium — the named engine validity seam does not exist; valuation is uncalibrated

- **Evidence:** `src/farmbench/engine/validity.ts` is absent (glob over `src/farmbench/**/validity.ts` finds only `src/farmbench/public/validity.ts:1-2`, which re-exports publication evidence from `src/farmbench/public/ops-validity.ts:1-46`). No validity helper calls `machineAgeYears`, `fullConditionValueCents`, `USED_MACHINE_CONDITION` or `AUCTION_AGE_DEPRECIATION_PER_YEAR` (full-tree grep). `machinery.ts:891` labels the 4%/year depreciation "provisional, pending M9 review", and `USED_MACHINE_CONDITION = 58` (`machinery.ts:275`) is catalog-independent. [[lat.md/validity#Publication gates]] [[lat.md/validity#Calibration and performance]]
- **Effect:** a stale or uncalibrated valuation cannot be flagged as invalid evidence; the suspected "validity-gated advisory" concern is unfounded, but the guard that would make the provisional constants trustworthy is also missing.
- **Fix:** either implement an engine-level valuation-validity seam with a machine-resale calibration band, or remove the nonexistent path from docs/prompts so reviewers are not sent to a dead reference.

## F-08 — Medium — machine sales bypass standing and collateral channels

- **Evidence:** `src/farmbench/tools/registry/machinery.ts` imports `adjustReputation` only for contractor bookings/cancellations (`:1346,1431`), not in `sell_machine` (`:477-577`); `machinery-auction.ts` has no reputation import at all. `lienSaleGuard` (`src/farmbench/engine/lender.ts:483-492`, documented as a no-op until a pledge writer exists) is called only by grain sale tools (`src/farmbench/tools/registry/markets.ts:173,1106`; `market-channels.ts:220`). [[lat.md/finance#Lender covenants and collateral]] [[lat.md/marketing-channels#Direct channels]]
- **Effect:** depreciation and repair outcomes do not reach buyer standing, and a pledged machine could be sold without the covenant check if pledging is ever enabled. The persona's "buyer standing" settlement channel is inert for machinery.
- **Fix:** call `lienSaleGuard` from both machine sale tools and post a bounded counterparty-reputation delta derived from realised-vs-book outcome, or explicitly document that machinery trades have no standing channel.

## F-09 — Medium — dead acquisition helpers with a caller-price mint seam

- **Evidence:** `buyMachine`, `sellMachine`, `leaseMachineCostCents`, `contractorHireCents` (`src/farmbench/engine/equipment-acquisition.ts:7-59`) have no `src/` caller; only tests import them (`tests/unit/engine/equipment-labour-input-safety-wellbeing.test.ts:10-12,46-50`; `tests/unit/engine/equipment-market-storage-calibration.test.ts:10,28`), contradicting the file header at `:1`. `sellMachine(state, machineId, proceedsCents)` adds the caller value directly to `finance.cashCents` (`:26-42`), bypassing the ledger recomputation noted in `registry/machinery.ts:367-373`.
- **Effect:** no live mint today (the helpers are unreachable), but the published API carries a dangerous pattern that would let a caller price a machine sale if wired; the duplicate path also invites confusion about which acquisition code is authoritative.
- **Fix:** delete the helpers or rewrite `sellMachine` to derive proceeds from the engine pricer and post through `applyEffects`, then add an unused-export/orphan regression check for `equipment-acquisition.ts`.

## F-10 — Low — the hours→age proxy may not move inside one year

- **Evidence:** `machineAgeYears` is `floor(engineHours/1000)` (`machinery.ts:901-907`), used machines mint at `engineHours: 2000` (`registry/machinery.ts:401`) → age 2, and `applyMachineWear` adds only per-order `lastProgressHours` (`machinery.ts:154-155`; `machinery-system.ts:146`). No committed artifact reports engine-hour totals (`docs/reference/scripted-year-baseline.json:14-45`).
- **Effect:** whether a fixed-seed 365-day season logs the extra 1000 hours needed to change the age factor is unverified; the documented 4%/year depreciation can be frozen at the purchase-age value for the whole run.
- **Fix:** publish cumulative `engineHours` in the reference artifact and add a seeded assertion that the age boundary is crossed; if it is not, retune `AUCTION_HOURS_SCALE`/the 1000 h ladder to the achievable season workload.

## F-11 — Low — stale profit prose in validity evidence

- **Evidence:** `lat.md/validity-evidence.md:11` says the shipped script "is profitable on one of the three seeds", but `docs/reference/scripted-year-baseline.json:16-43` records `profitable:true` for seeds 1, 2 and 3 (profitCents 240,167 / 1,400,425 / 1,761,889). The sibling heavy-rain audit's negative profit figures (from an older artifact) are likewise stale. [[lat.md/validity-evidence#Baselines]]
- **Effect:** an auditor reading the prose may mis-state the benchmark baseline; this audit uses the committed artifact. No engine behavior is affected.
- **Fix:** update `lat.md/validity-evidence.md:11` (and any cross-persona summary that quotes old profit figures) to match the artifact, and have `scripts/check-reference-year.ts` assert the prose/artifact agree or keep the prose free of specific counts.

## F-12 — Info — single seed-1 probe ran; EIO not reproduced but no machine tool exercised

- **Evidence:** one attempted probe, `/workspace/farmer-bench/node_modules/.bin/bun src/farmbench/cli.ts run --seed 1`, completed (`run started`/`run completed`, `noop_loop`) with `steps: 1460`, `finalHash: 8a648f99018c343e6ab8d724fc7160ac3ce2d0e468c09694dd3a4baca67fa4a2`, `navCents: 19359296`. `README.md:5` states this default is a no-op run through the dispatcher. The brief-predicted `EIO reading .../src/farmbench/core/rng.ts` did not occur on this single attempt; no further probe was run.
- **Effect:** clock/dispatcher plumbing is runtime-confirmed, but there is no observed result code or ledger balance for `buy_machine`, `repair_machine` or `settle_machine_auction`; all mechanic findings remain source-verified.
- **Fix:** when the mount is stable, run one `createRun → createSession → invokeTool` probe on seed 1 through the full machine loop and record real codes/balances in stage 8; do not treat the noop NAV as evidence of the strategy.

## Recommended fix order

1. **F-02** — expose hours, condition, resale value and the stable basis through `buildObservation`/`get_machinery_status` and a valuation tool; without perception the loop cannot be played.
2. **F-03, F-04** — unify both sale paths on one engine pricer with condition applied once and age/hours always included.
3. **F-06, F-10** — add the `machine_age_resale` seed-1 driver/scenario and publish engine hours so age depreciation is demonstrably live across 365 days.
4. **F-05** — decide the repair economics (break the quote/basis symmetry or document neutrality) and expose net-NAV deltas in tool responses.
5. **F-07** — create the missing engine valuation-validity/calibration seam or remove the dead path from the design docs.
6. **F-08, F-09** — route machine sales through standing/collateral channels and delete or secure the dead caller-price helpers.
7. **F-11, F-12** — refresh stale evidence prose and rerun a full machine-loop probe once EIO-free access is available.
