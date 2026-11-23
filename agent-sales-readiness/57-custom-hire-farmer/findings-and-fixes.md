# Findings and fixes — custom-hire farmer

Severity-ranked findings from a source-verified audit of the custom-hire sales/valuation loop. Every section-4 symbol and every helper named by the design docs was opened in source and its callers traced across `src/` and `tests/`; tool registration, dispatcher routes, offer/work-order binding, settlement, scoring and simulation systems were checked. The shared brief predicted `EIO reading .../rng.ts` probe failures, but the single fixed-seed probe **did** execute here, so its real observed values are recorded verbatim (F-01/F-02/F-10/F-11) and no outcome was fabricated. No live model provider was invoked. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **High** | Caller-supplied rate/units are accepted whenever no offer has been posted; the engine quote is not authoritative by default. | 2, 7, 8 |
| F-02 | **High** | When the phase cap is exhausted, the early return skips late liability and the standing hit, so late work is consequence-free. | 5, 6, 7 |
| F-03 | Medium-High | Standing hit mutates a `neighbour:*` reputation key no sale path reads and never touches community neighbour standing. | 6, 8 |
| F-04 | Medium-High | Orientation exposes no offer/rate/licence/cap view; `custom_work` opportunity is gated until ancillary already exists. | 1 |
| F-05 | Medium | Stale `// @intentional-unwired` header contradicts live callers of all five helpers. | 3 |
| F-06 | Medium | Margin helper is repurposed with `rateCents:1`; documented machine/crew consumption and cost basis are absent. | 3 |
| F-07 | Medium | Generic fallback schema has no required input fields and advertises caller price knobs with no offer-first constraint. | 1, 2, 7 |
| F-08 | Low | `ancillary_ghost` exploit bot checks fabricated input, not the real dispatcher tool. | 5, 8 |
| F-09 | Medium | No custom-hire driver or committed seed artifact; the reference year relies on the caller-price path. | 8 |
| F-10 | Info (works) | The suspected advisory-only seam is fully wired: margin, caps, liability, dominance and standing helpers settle real cash/ledger/reputation. | 3–7 |
| F-11 | Info (works) | Fixed-seed probe **ran** (brief's EIO not reproduced); real values recorded, no live provider used. | all |
| F-12 | Low | `validity-evidence.md` prose disagrees with the committed baseline on seed profitability. | 8 |

---

## F-01 — High — caller price accepted when no offer is posted

- **Evidence:** `record_ancillary_income` builds `listedOffers` by filtering `programsState.applications` for `custom_offer:` keys (`src/farmbench/tools/registry/finance.ts:1725-1730`); `listedOffer` stays `null` when the list is empty (`:1733-1737`), so `:1789-1791` uses `listedOffer?.rateCents ?? numberArg(input,'rateCents',0)` and `?? numberArg(input,'units',0)`. The only check is positivity (`:1792-1799`). Unit tests settle caller rates without posting offers (`tests/unit/tools/tier0-money-exploits.test.ts:39-56,62-75`; `tests/unit/engine/waste-rumour-ancillary.test.ts:150-172`). Probe (ran): no offer, `rateCents:10000, units:10` → `grossCents:100000, recordedCents:6000, netCents:6000`, cash 10,000,000 → 10,006,000. By contrast, with `OFFER-A:500:2` posted, caller `rateCents:999999, units:999` produced `grossCents:1000` — the published rate/units were authoritative.
- **Effect:** the offer gate is optional. An agent can mint up to the phase cap per phase per day with self-supplied price/units, and the scripted driver depends on exactly this (`scripted.ts:25,540-544`). The prompt's "caller-supplied price is rejected" requirement fails in the default no-offer state. [[lat.md/validity#Exploits, metamorphic, and counterfactual]]
- **Fix:** delete the `?? numberArg(...)` fallback at `:1789-1791` and return `NO_OFFER` unconditionally when `listedOffer === null`; post an offer first in the scripted driver so the reference year is unchanged; add a dispatcher regression test that a no-offer call with large caller price returns `NO_OFFER` and leaves cash untouched.

## F-02 — High — cap exhaustion silently cancels late liability and standing

- **Evidence:** `liabilityCents = Math.min(recordedCents, customWorkLateLiabilityCents(...))` (`finance.ts:1900-1903`), so it is zero when `recordedCents === 0`. With `costCents === 0`, the early return at `:1913-1929` fires before the standing block at `:2047-2056` and returns an envelope with no `liabilityCents` or `standingHit`. Probe (ran): after the morning cap was consumed, `offerId:'OFFER-A', daysLate:2, clientId:'neighbour:neighbour-hansen'` returned `OK, grossCents:1000, recordedCents:0, netCents:0`, no penalty fields, and neighbour reputation score stayed 50. The module doc states the liability exists precisely to make over-booking net negative (`src/farmbench/engine/ancillary-income.ts:132-137`).
- **Effect:** a late or failed job booked after the phase cap is full has zero cash and zero standing consequence — the central risk of the persona's strategy is unenforced, and the agent gets an `OK` with no signal. [[lat.md/enterprise-economics#Ancillary income]]
- **Fix:** compute `customWorkLateLiabilityCents` from promised value (not `min(recordedCents, ...)`) above the early return and post it as a standalone `losses` debit even when no income is payable; always move the `adjustReputation` call above the return and include `liabilityCents`/`standingHit` in every result envelope.

## F-03 — Medium-High — standing hit is economically inert

- **Evidence:** `adjustReputation(working, clientId, -standingHit, ...)` writes `state.reputation.counterparties['neighbour:<id>']` (`finance.ts:2049-2055`; `src/farmbench/engine/reputation.ts:119`). Sale pricing reads reputation only for `COUNTERPARTY.elevator` (`src/farmbench/tools/registry/markets.ts:201-205` → `src/farmbench/engine/market-system.ts#counterpartySalePriceCents:818-831`) or an elevator `dest` id (`src/farmbench/tools/registry/logistics.ts:627`); `COUNTERPARTY` has no neighbour key (`reputation.ts:18-28`). Community neighbour standing is a separate seam (`src/farmbench/engine/community.ts#adjustNeighbourStanding:220`, `#communityStandingMultiplier:77`) that the ancillary path never calls. `tests/unit/engine/waste-rumour-ancillary.test.ts:174-189` confirms only the score drop, not any price/term effect.
- **Effect:** the standing hit is a real, observable state mutation (scores/bands appear in `buildObservation`, `observe.ts:1895-1903,2020`) but changes no price, term or community standing, so "late work damages standing" is false in economic terms. [[lat.md/community-welfare#Counterparty reputation]]
- **Fix:** route custom-work clients to a counterparty id the sale paths actually price, or add a neighbour-buyer sale path; also call `adjustNeighbourStanding` so community multipliers move, and expose `buyerStandingAfter`/`neighbourStandingAfter` in the result and observation.

## F-04 — Medium-High — orientation cannot discover the custom-hire business

- **Evidence:** `buildObservation` (`src/farmbench/engine/observe.ts:1965-2020`) has no offer, rate, licence or cap fields; its opportunity slice is `visibleOpportunities.slice(0, MAX_OBSERVED_OPPORTUNITIES)` (`:44,1972-1979`). The `custom_work` opportunity (`src/farmbench/engine/profit-opportunities.ts:290-294`) has relevance 0 until `extended['ancillary'] !== undefined` (`:435,518-520`), and `post_custom_offer` has no opportunity entry. [[lat.md/tools#Observations]]
- **Effect:** an agent relying on the normal observe→act loop cannot learn that custom work exists, what to post, or how much cap remains, and must guess tool names and arguments; a capped job's dominance notice appears only after the fact.
- **Fix:** add a `customWork` observation view (offers, rate/units, licence, `phaseCapCents`, `recordedThisPhaseCents`, `remainingCapCents`, `dominanceTripped`) and a `post_custom_offer` opportunity with `enablingTool` hints on `NO_OFFER`/`LICENCE_REQUIRED`.

## F-05 — Medium — stale `@intentional-unwired` source header

- **Evidence:** `src/farmbench/engine/ancillary-income.ts:1` says "other helpers in this module are public API only", but `customWorkMarginCents` and the other four are imported and called by `src/farmbench/tools/registry/finance.ts:5-14,1838,1850,1902,1904,2049`. `lat.md/enterprise-economics.md:11` correctly describes the wiring, so the source comment alone is wrong.
- **Effect:** an agent reading source to decide whether the helpers matter can wrongly conclude they are advisory, undermining trust in the code as design documentation.
- **Fix:** delete or correct the header to point at `record_ancillary_income` as the live caller; add a code comment at each helper's call site instead.

## F-06 — Medium — margin helper repurposed; capacity and cost basis absent

- **Evidence:** `customWorkMarginCents({ rateCents: 1, units: recordedCents, ... })` at `finance.ts:1904-1911` bypasses the helper's documented rate×units revenue (`src/farmbench/engine/ancillary-income.ts:94-130`). The module doc claims jobs consume "owner or worker hours, machine hours or risk" (`:5-6`), but the tool only checks owner hours against a constant 12 (`finance.ts:98,1806-1823`); contractor/machine helpers (`src/farmbench/engine/machinery.ts:1047,1148`, [[lat.md/machinery-labor#Contractor capacity]]) are never linked to ancillary settlement. Costs are caller-supplied with only positivity rounding (`:1855-1870`).
- **Effect:** margin-to-cash is real, but two price computations can drift, and the agent can settle custom work without a free machine/crew and can understate costs to inflate net cash.
- **Fix:** use one authoritative revenue basis (published rate/units) for both helper and settlement, bind machine/crew or contractor capacity at the tool boundary, and validate cost fields against catalog-derived ceilings.

## F-07 — Medium — misleading generic tool schema

- **Evidence:** `docs/reference/tools/finance-32.json` is the broad fallback (`:9-14`) with `rateCents`/`units` as plain numbers (`:631,899`), `offerId` as string (`:528`), `daysLate` untyped (`:197`), and no required input fields (`required:['ok','code']` at `:1006-1009` belongs to the output schema). `src/farmbench/tools/input-schema-fallbacks.ts:303,339,341,372,374` lists the keys globally without per-tool narrowing. [[lat.md/tool-domains#Schema fallbacks]]
- **Effect:** native tool-callers are told they may send price and units with no offer and are never warned that the engine price is authoritative only after posting; this is the schema-level cause of F-01.
- **Fix:** hand-write a narrow schema for `record_ancillary_income` with `offerId` required and price/units rejected as unknown; narrow `post_custom_offer` to its four real arguments.

## F-08 — Low — `ancillary_ghost` exploit bot is synthetic

- **Evidence:** the bot's margin uses `input.ancillary ?? { revenueCents: 300_000, debitCents: 320_000 }` (`src/farmbench/validity/exploits.ts:414-417`) and reports `revenueCents - debitCents` (`:522-525`); no dispatcher call to `record_ancillary_income` is made. [[lat.md/validity#Exploits, metamorphic, and counterfactual]]
- **Effect:** the zero-profit exploit gate cannot detect F-01 or F-02, so a caller-priced job or cap-exhausted late job passes validity unnoticed.
- **Fix:** replace the fabricated input with a seeded dispatcher scenario that posts an offer, over-rates it, and books a late job, then assert cash and standing deltas.

## F-09 — Medium — no custom-hire driver or committed seed artifact

- **Evidence:** `src/farmbench/runner/scripted.ts:540-544` calls `record_ancillary_income` with caller-supplied `rateCents:8500` and never posts an offer; `docs/reference/scripted-year-baseline.json` records only NAV/profit/harvest counts (`:18-23,29-34,39-44`). No custom-hire scenario, cash delta, cap trace or standing trace is committed, and [[lat.md/agent-readiness#Sales and valuation prompts]] says the sales prompt set has not been run into artifacts.
- **Effect:** no reproducible full-season proof that custom-hire value reaches cash/NAV/standing with the offer gate and penalties engaged; the only artifact depends on the F-01 seam. [[lat.md/validity-evidence#Baselines]]
- **Fix:** add `scripted_custom_hire_year` (post offers, settle across phases, one late job to a real neighbour) and commit a seed-1/2/3 artifact with cash deltas, `recordedThisPhaseCents`, settled offer ids, standing scores and NAV.

## F-10 — Info (works) — the suspected advisory-only seam is actually wired

- **Evidence:** all five section-4 helpers have live production callers in `record_ancillary_income`: `ancillaryDominanceGuard` (`finance.ts:1838`), `cappedAncillaryIncomeCents` (`:1850`), `customWorkLateLiabilityCents` (`:1902`), `customWorkMarginCents` (`:1904`) and `customWorkStandingHit` (`:2049`). They produce a balanced `postLedgerEntry` (`:1930-2008`), rewrite cash (`:2013`), accumulate the phase-cap seam (`:2034-2045`) and mutate reputation (`:2050-2055`). `tests/unit/tools/tier0-money-exploits.test.ts:39-75`, `tests/unit/engine/waste-rumour-ancillary.test.ts:148-236` and `tests/unit/engine/wave-i-certifications-programs.test.ts:404-441` cover the wiring; the probe confirmed +6,000 cents and a published-price rejection.
- **Effect:** margin, caps, liability, dominance and standing are real mechanics, not display-only — this is the passing core of the audit. [[lat.md/enterprise-economics#Ancillary income]]
- **Fix:** none required; preserve these mechanics while fixing F-01–F-09 and pin their exact numbers in regression tests.

## F-11 — Info (works) — fixed-seed probe availability

- **Evidence:** one probe was attempted with `/workspace/.tools/bun -e`, `createRun({seed:1})` → `createSession` → `invokeTool`. It executed: `before cash 10000000`; no-offer call `OK` with `grossCents 100000 / recordedCents 6000 / netCents 6000 / cappedCents 94000 / dominanceTripped true / phaseCapCents 6000`; `post_custom_offer` `OK`; listed-offer call with caller price 999999×999 produced `grossCents 1000`, `recordedCents 0` (cap exhausted), no penalty fields, neighbour score 50; phase `morning`. The brief's predicted `EIO reading .../src/farmbench/core/rng.ts` and shared-mount `Input/output error` did **not** reproduce. No live model provider was used.
- **Effect:** the caller-price and cap-exhaustion findings are probe-backed, while full-season and standing-propagation conclusions remain source/artifact-verified because no 365-day custom-hire run was part of the probe. Filesystem flakiness may make a future rerun differ, so both source and committed artifacts are cited. [[lat.md/validity-evidence#Baselines]]
- **Fix:** none required; keep recording probe outcomes verbatim rather than assuming the brief's EIO condition.

## F-12 — Low — baseline prose drift

- **Evidence:** `lat.md/validity-evidence.md:11` states the shipped script "is profitable on one of the three seeds", while `docs/reference/scripted-year-baseline.json:21,31,41` marks seeds 1/2/3 all `profitable:true` (profitCents 240167/1400425/1761889).
- **Effect:** an agent reading the doc may draw the wrong conclusion about the reference year when framing stage-8 settlement evidence.
- **Fix:** update the prose to match the committed artifact (or generate it from the artifact) and keep the artifact authoritative. This audit did not modify `lat.md/`.

## Recommended fix order

1. **F-01, F-02** — make a published offer mandatory for settlement and stop cap exhaustion from cancelling late liability/standing; without these the offer gate and late-risk strategy are not real.
2. **F-03** — route the standing hit to a price/term-relevant counterparty and to community neighbour standing so it has economic consequence.
3. **F-04, F-07** — expose offers/rate/licence/caps in observation and replace the generic schema with narrow offer-first arguments so the agent can plan the loop.
4. **F-06, F-05** — unify the revenue/margin basis, bind capacity and validate costs, and correct the stale unwired header.
5. **F-09, F-08** — add the seeded custom-hire driver/artifact and make `ancillary_ghost` drive the real dispatcher tool, then verify no caller-priced mint and a positive cash/NAV delta on seed 1.
6. **F-12** — reconcile the baseline prose with the committed artifact.
