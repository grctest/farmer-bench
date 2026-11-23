# Findings and fixes — machinery-auction farmer

Severity-ranked findings from a source-verified audit of the machinery-auction operational loop. Every section-4 symbol was opened in source and its callers traced across `src/` and `tests/`; dispatcher exposure, argument schemas, work-order binding, cash/equipment/NAV settlement and the simulation systems were checked. The fixed-seed (`--seed 1`) dispatcher probe **ran successfully in this environment** (bun 1.3.14; no `EIO reading .../rng.ts` and no 9p `Input/output error` observed), so findings rest on real observed tool results plus the committed `docs/reference/scripted-year-baseline.json`. No live model provider was used. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | Info (works) | Auction list/settle/relist are live: real cash, equipment removal, NAV movement, balanced ledger, caller price ignored. | 2–6 |
| F-02 | Medium-High | No auction lots, reserve guidance or hammer estimate in `buildObservation`; book basis hidden; no auction read tool — reserve is set blind. | 1, 3, 5 |
| F-03 | Medium | No fixed-seed 365-day driver exercises an auction; committed baseline profit is crop-only. | 8 |
| F-04 | Medium | Hammer keyed to settlement day, not listing day; no auction-day event or expiry; waiting silently re-prices the lot. | 2, 7 |
| F-05 | Medium | Gain/loss book basis differs from NAV resale basis; no reconciled `navDeltaCents`; no buyer-standing/receivable effect. | 4, 8 |
| F-06 | Low | Documented acquisition helpers `buyMachine`/`sellMachine`/`leaseMachineCostCents` have no production caller; docs/artifact profitability prose is stale. | 4, 8 |
| F-07 | Info (probe) | Fixed-seed `--seed 1` dispatcher probe was available and succeeded here; all reported numbers are observed, not fabricated. | all |

---

## F-01 — Info (verified working, no fix required)

- **Evidence:** `auctionToolEntries` (`src/farmbench/tools/registry/machinery-auction.ts:21`) is spread into `machineryToolEntries` (`src/farmbench/tools/registry/machinery.ts:581`) and the canonical registry (`registry.ts:162`); seed-1 `listTools` reported all three names EXPOSED. `auctionRealisedGrossCents` (`machinery.ts:926`), `auctionMeetsReserve` (`:982`), `auctionSettlement` (`:1008`) and `AUCTION_RELIST_COST_CENTS` (`:886`) have live production callers at `machinery-auction.ts:157,167,191,328-368` and `registry/machinery.ts:504`. Seed-1 probe: failed 5,000,000 reserve → `sold:false / reserve_not_met`, cash 9,055,000 unchanged, machine held; second settle `NEEDS_RELIST`; relist −7,500 cash; settle with caller prices 999,000,000 → engine gross 360,944, commission 10,828, transport 15,000, proceeds 335,116, cash 9,382,616, machine removed, NAV −216,378, ledger balanced. `tests/unit/engine/machinery-configuration-uptime.test.ts:823-883` asserts the same chain. [[lat.md/machinery-labor#Acquisition and auctions]] [[lat.md/scoring#NAV and outcomes]]
- **Effect:** The narrow auction lens is genuinely end-to-end: the mechanic mutates cash, equipment state and NAV rather than emitting a notice, and the engine quote is authoritative over caller input. Determinism reruns matched exactly (`gross 360944 / noise 0.0737`).
- **Fix:** None required. Preserve these call chains when refactoring; keep the anti-mint tests in `tool-dispatcher-continued.test.ts:488-505` as a regression gate.

## F-02 — Medium-High — auction value is invisible before the agent commits

- **Evidence:** `buildObservation` (`src/farmbench/engine/observe.ts#buildObservation:895`) has zero `auction`/`listing`/`reserve`/`hammer` matches; `state.machineAuctions` (`state/types.ts:466-467`) has no read tool (the only registry entries are `machinery-auction.ts:25,111,284`); `get_machinery_status` exposes condition/hours but not `purchaseCostCents`/`resaleValueCents` (`registry/machinery.ts:209-252`), while the hammer's book is `purchaseCostCents ?? resaleValueCents` (`machinery-auction.ts:156`). The relist fee (`machinery.ts:886`) is likewise absent from any observation. [[lat.md/tools#Observations]]
- **Effect:** The agent sets a reserve and pays a relist fee without any quote, reserve band or listing-status view; a too-high reserve deterministically burns 7,500 with no warning. This is the main blocker to the persona's "read hammer, then set reserve" workflow.
- **Fix:** Add a read-only `get_auction_quote` calling `auctionRealisedGrossCents` + `auctionSettlement` with state-derived seed/day/book; add `bookCents` to `get_machinery_status` (`:209-252`); project `machineAuctions` into `buildObservation` with a `not_sold` alert carrying `enablingTool:'relist_machine_auction'`, and add a `get_machine_auctions` read tool.

## F-03 — Medium — no season-level auction evidence

- **Evidence:** Grep of `src/farmbench/runner/scripted.ts` and `scripts/check-reference-year.ts` found no `auction`, `list_machine`, `settle_machine` or `relist` token. `docs/reference/scripted-year-baseline.json:14-45` records only crop-lot harvests (`harvestedCropLots:1`) and profit from the crop path; seed 1 profit 240,167. [[lat.md/validity-evidence#Baselines]]
- **Effect:** The committed 365-day reference cannot show whether an auction-driven agent profits or even completes a season; the cash/NAV proof exists only in isolated tool tests and the seed-1 probe. The benchmark gives the persona no reproducible season score to chase.
- **Fix:** Add a seed-1 scripted/QA branch that buys, lists with a doomed reserve, fails, relists and sells, publishing opening/terminal NAV, cash delta and `relistCostCents` in a committed artifact; have `scripts/check-reference-year.ts` verify those values against a fresh dispatcher run. [[lat.md/validity-evidence#Baselines]]

## F-04 — Medium — settlement-day RNG and no auction close

- **Evidence:** `auctionRealisedGrossCents` draws on `state.clock.day` supplied at settle time (`machinery-auction.ts:163`), while `listing.listedDay` (`:95`) and `listedYearIndex` (`:94`) are stored but unused at settle (`:162-164`). Probe: same seed/machine on day 1/30/200 → 360,944/345,312/343,362. No auction event or expiry exists in `events.ts`/`observe.ts`; a `not_sold` listing persists until an explicit relist (`:300-310`). [[lat.md/simulation#Determinism]] [[lat.md/events-markets#Events]]
- **Effect:** Waiting changes the hammer with no published signal; a failed listing never closes on its own, so an inattentive agent leaves dead state. A "same hammer settles twice" expectation is false: a repeat settle is `AUCTION_CLOSED` (`:127-133`).
- **Fix:** Use `listing.listedDay`/`listedYearIndex` as the RNG coordinate or publish an `auctionSaleDay`; add a bounded listing lifetime and a night pass that withdraws stale `open` listings; state in the tool description that the quote is seed+day+machine specific and a listing settles once.

## F-05 — Medium — book basis for gain/loss differs from NAV; no standing/receivable path

- **Evidence:** Settlement's `bookValue = min(purchaseCostCents, equipment-ledger balance)` (`machinery-auction.ts:193-198`) produced `lossCents 609,884` in the seed-1 probe, but NAV machinery is `resaleValueCents` (`scoring.ts:339-342`) so NAV fell only 216,378. Proceeds are immediate cash (`:200-208`); there is no `settleDueCollections`, default haircut or `directStandingDelta` for auctions. [[lat.md/marketing-channels#Forward contracts and collections]] [[lat.md/scoring#NAV and outcomes]]
- **Effect:** The agent cannot reconcile reported loss to its score change, and "buyer standing" is structurally unmeasurable in this channel. The mechanic is cash/NAV-real but not fully auditable.
- **Fix:** Return `navDeltaCents` from the settle handler computed from `resaleValueCents` and the cash credit; align `gainCents`/`lossCents` to that basis; if standing is in scope, route a state-derived standing delta into the existing standing seam, otherwise document auctions as cash-only.

## F-06 — Low — dead documented helpers and stale profitability prose

- **Evidence:** `buyMachine` (`src/farmbench/engine/equipment-acquisition.ts:7`), `sellMachine` (`:26`) and `leaseMachineCostCents` (`:46`) have no production callers — only `tests/unit/engine/equipment-labour-input-safety-wellbeing.test.ts:46,50` and `tests/unit/engine/equipment-market-storage-calibration.test.ts:28-29` — despite the `@intentional-unwired` comment at `:1` that says machinery tools consume them, and despite [[lat.md/machinery-labor#Acquisition and auctions]] naming them as the ownership movers. `lat.md/validity-evidence#Baselines:11` says the script is "profitable on one of the three seeds" and "unprofitable on all three seeds", but the committed artifact shows all three profitable. [[lat.md/validity-evidence#Baselines]]
- **Effect:** An agent reasoning from the docs may follow a sale helper that never runs in the season, and may trust a stale profitability sign. Neither changes the live auction tool path.
- **Fix:** Either wire those helpers into the live `buy_machine`/`sell_machine` tools or correct the `@intentional-unwired` comment and the [[lat.md/machinery-labor#Acquisition and auctions]] prose to say the registry tools own the live path; update the baselines prose and `README.md:3,5` to match the committed artifact.

## F-07 — Info (probe outcome, not an unavailability) — fixed-seed probe reproduced here

- **Evidence:** The brief anticipated `EIO reading .../src/farmbench/core/rng.ts` and intermittent 9p errors, but this run observed none: `node_modules/.bin/bun` and `/workspace/.tools/bun` both reported 1.3.14 and every `createRun`/`createSession`/`invokeTool`, `listTools`, determinism and `assertLedgerBalanced` invocation returned real output (values in the folder README and stages 2–7). No provider call was made.
- **Effect:** All reported numbers are observed, not fabricated; runtime unreproducibility is not a finding for this audit. The EIO limitation remains a documented risk for other parallel audits in this batch.
- **Fix:** None for this audit. If CI later reproduces EIO on `rng.ts`, fall back to the committed artifacts and the unit-test assertions rather than inventing probe output.

## Recommended fix order

1. **F-02** — add the quote/read tools and auction view so the agent can set a reserve and perceive a failed listing; this is the only blocker to the persona's stated workflow.
2. **F-03** — add a seed-1 auction branch to the scripted driver/reference artifact so the mechanic has season-level evidence.
3. **F-04** — pin the hammer to the listing day and publish an auction close/expiry so waiting cannot silently re-price the lot.
4. **F-05** — reconcile gain/loss to NAV with an explicit `navDeltaCents`, and decide/document the standing question.
5. **F-06** — correct the dead-helper and stale-baseline documentation so the agent reasons from the live tool path.
6. **F-01 / F-07** — preserve the verified call chains and anti-mint tests; keep probe outputs reproducible and never fabricate them.
