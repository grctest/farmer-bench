# Findings and fixes — custom-hire farmer (v2)

Severity-ranked findings from an original source-verified audit of the custom-hire sales/valuation loop against the **current** tree. Every section-4 symbol and every helper named by the docs was opened in source and its callers traced across `src/` and `tests/`; tool registration, dispatcher routes, offer/work-order binding, settlement, reputation, scoring, exploit gates and committed artifacts were checked. One fixed-seed dispatcher probe was attempted and failed with EIO on four retries (F-10), so no runtime envelope is claimed; no live model provider was used.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **High** | Caller-supplied `rateCents`/`units` are accepted whenever no offer is posted; the engine price is not authoritative by default. | 2, 4, 7, 8 |
| F-02 | **High** | Cap exhaustion silently cancels late liability and the standing hit, returning `OK` with no penalty fields. | 4, 5, 6, 7 |
| F-03 | Medium-High | Standing hit mutates a client/`processor`-style reputation key no sale path prices and never touches community neighbour standing. | 6, 8 |
| F-04 | Medium-High | Orientation cannot discover custom work until ancillary income already exists, and shows season income as the phase cap. | 1, 4 |
| F-05 | Medium | Margin helper is repurposed with `rateCents:1`; costs are caller-supplied and no machine/crew capacity is bound. | 3, 5 |
| F-06 | Low | `ancillary_ghost` exploit bot checks fabricated input, not the real dispatcher tool. | 5, 8 |
| F-07 | Medium | Closed tool schema has no offer-first required arguments and advertises caller price knobs. | 1, 2, 7 |
| F-08 | Info (works) | The suspected advisory-only seam is wired: all five helpers settle real cash/ledger/cap/reputation. | 3–7 |
| F-09 | Medium | Committed `custom_hire` scenario uses the caller-price path and records no cap/late/standing/NAV trace. | 8 |
| F-10 | Info (limitation) | Fixed-seed probe unreproducible: EIO on `facade.ts`/`dispatcher.ts` reads across four retries. | all |

---

## F-01 — High — caller price is accepted with no posted offer

- **Evidence:** `record_ancillary_income` builds `listedOffers` from `custom_offer:` application keys (`src/farmbench/tools/registry/finance.ts:1660-1662`); `listedOffer` stays `null` when none exist, and `:1719-1724` uses `listedOffer?.rateCents ?? numberArg(input,'rateCents',0)` and `?? numberArg(input,'units',0)`. The only guard is positivity (`:1725-1733`); there is no unconditional `NO_OFFER` (unlike the branch at `:1668-1704` that applies once any offer exists). The committed scenario calls the tool with `rateCents:10_000, units:1` and no offer (`src/farmbench/runner/scripted.ts:1198-1206`), recording +6,000 cash in `docs/reference/scripted-year-baseline.json`.
- **Effect:** an agent can mint up to the phase/season cap per call with a self-supplied rate, and the "engine/published quote is authoritative" property fails in the default state. The source comment at `finance.ts:1657-1659` claiming "otherwise NO_OFFER" is contradicted by the code. [[lat.md/validity#Validity#Exploits, metamorphic, and counterfactual]]
- **Fix:** delete the `?? numberArg(...)` fallbacks and return `NO_OFFER` whenever `listedOffer === null` for custom work (`wageOnly` stays exempt); post an offer in the scripted driver; add a dispatcher regression test that a no-offer call with a large caller price leaves cash unchanged.

## F-02 — High — cap exhaustion cancels late liability and standing

- **Evidence:** `liabilityCents = Math.min(recordedCents, customWorkLateLiabilityCents({ rateCents, units, daysLate }))` (`finance.ts:1837-1840`), so it is zero when `recordedCents === 0`. With `costCents === 0` the early return at `:1850-1870` fires before the standing block at `:1986-1995`, returning `OK` with `grossCents`, `recordedCents:0`, `netCents:0`, cap and dominance fields but no `liabilityCents` or `standingHit`. The module doc states the liability exists precisely to make over-booking net negative (`src/farmbench/engine/ancillary-income.ts:148-153`).
- **Effect:** a late or failed job booked after the phase cap is consumed has zero cash and zero standing consequence — the persona's central risk is unenforced, and the tool emits a success code with no signal. [[lat.md/enterprise-economics]]
- **Fix:** compute `customWorkLateLiabilityCents` from promised value above the early return and post it as a standalone `losses` debit even when no income is payable; move `adjustReputation` above the return; include `liabilityCents`/`standingHit` in every result envelope.

## F-03 — Medium-High — the standing hit is economically inert

- **Evidence:** `adjustReputation(working, clientId, -standingHit, ...)` uses a caller/default client key (`finance.ts:1814-1818,1989-1994`). `COUNTERPARTY` has no neighbour key (`src/farmbench/engine/reputation.ts:18-28`); the priced sale path is `counterpartySalePriceCents` with `COUNTERPARTY.elevator` (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:151-155`). Community neighbour standing (`src/farmbench/engine/community.ts#adjustNeighbourStanding`) is never called. A score drop is observable via `observe-views.ts:1990-1995` but changes no price or term.
- **Effect:** "late custom work damages standing and therefore future buyer terms" is false in economic terms; the agent has no price signal to Moderate over-booking. [[lat.md/community-welfare#Community and welfare#Counterparty reputation]]
- **Fix:** route clients to a priced counterparty or add a neighbour-buyer sale path consuming the client score; also call `adjustNeighbourStanding` and publish `buyerStandingAfter`/`neighbourStandingAfter` in the result and observation.

## F-04 — Medium-High — orientation cannot discover the business or the remaining cap

- **Evidence:** `custom_work` opportunity relevance is `customActive ? 25 : 0` with `customActive = extended['ancillary'] !== undefined` (`src/farmbench/engine/profit-opportunities.ts:553,636-638`); the `customHire` sales slice is assigned only when offers exist (`observe-views.ts:772-779`) and reports `capCents` from season-to-date income (`extendedSystems.ancillary.incomeCents`) rather than `phaseAncillaryCapCents` (`ancillary-income.ts:46-52`; `finance.ts:1779-1782`). [[lat.md/tool-catalog#Tool catalog#Observation and memory]]
- **Effect:** a fresh agent cannot learn that custom work exists or how much phase headroom remains without guessing tool names and calling settlement first; the dominance notice arrives only after the fact.
- **Fix:** give `custom_work` non-zero relevance on a fresh farm, add a `post_custom_offer` opportunity, and always emit a `customHire` slice with phase cap, recorded-this-phase, remaining phase/season cap and dominance state.

## F-05 — Medium — margin basis and capacity are not authoritative

- **Evidence:** `customWorkMarginCents({ rateCents: 1, units: recordedCents, ... })` (`finance.ts:1841-1848`) bypasses the documented rate×units revenue basis (`ancillary-income.ts:110-146`); costs come from `numberArg` with positivity only (`finance.ts:1792-1808`); the only capacity gate is owner hours against a constant (`OWNER_ANCILLARY_HOURS_AVAILABLE`, `:1734-1748`). Contractor/machine helpers (`contractor-capacity.ts#contractorQuotedRateCents`, `machinery.ts#repairQuoteCents`) have no live ancillary caller.
- **Effect:** two price computations can drift, an agent can inflate net cash by understating costs, and custom work can settle without a free machine or crew. [[lat.md/machinery-labor#Machinery, labor, and stores#Contractor capacity]]
- **Fix:** use one published rate×units basis for gross, margin and liability; bind machine/crew or contractor capacity at the tool boundary; validate costs against catalog-derived ceilings.

## F-06 — Low — `ancillary_ghost` exploit bot is synthetic

- **Evidence:** the bot uses `input.ancillary ?? { revenueCents: 300_000, debitCents: 320_000 }` and reports `revenueCents - debitCents` (`src/farmbench/validity/exploits.ts:414-417,525-528`); no dispatcher call to `record_ancillary_income` is made, though the bot is registered at `:258-261`.
- **Effect:** the zero-profit exploit gate cannot detect F-01 or F-02, so a caller-priced job or a cap-exhausted late job passes validity unnoticed. [[lat.md/validity#Validity#Exploits, metamorphic, and counterfactual]]
- **Fix:** drive the real dispatcher tool in a seeded scenario that posts an offer, over-rates it and books a late job, then assert cash and standing deltas.

## F-07 — Medium — misleading closed tool schema

- **Evidence:** `record_ancillary_income` is listed in `src/farmbench/tools/input-schema-fallbacks.json` with `rateCents`, `units`, `offerId`, `daysLate`, `clientId` and cost keys as independent optional properties; `docs/reference/tools/finance-32.json` has `additionalProperties:false` but no `required` input alternatives (`required:['ok','code']` is the output schema). Provider schemas are built by `fallbackArgKeysFor` → `registry.ts:240-252` and required alternatives by `withRequiredArgs` (`:337-355`), which has no entry for this tool.
- **Effect:** native tool-callers are told they may send a price with no offer and are never warned that the published price is authoritative only after posting — the schema-level cause of F-01. [[lat.md/tool-domains#Tool domains#Schema fallbacks]]
- **Fix:** hand-write a narrow schema requiring `offerId` for custom work and rejecting `rateCents`/`units`; narrow `post_custom_offer` to its four real arguments.

## F-08 — Info (verified working) — the suspected advisory-only seam is fully wired

- **Evidence:** all five section-4 helpers have live production callers in `record_ancillary_income`: `ancillaryDominanceGuard` (`finance.ts:1767`), `cappedAncillaryIncomeCents` (`:1785`), `customWorkLateLiabilityCents` (`:1839`), `customWorkMarginCents` (`:1841`) and `customWorkStandingHit` (`:1988`). They produce a balanced `postLedgerEntry` (`:1871-1949`), rewrite cash (`:1950-1955`), accumulate the cap seam (`:1975-1984`) and mutate reputation (`:1989-1995`); the stale `@intentional-unwired` header was replaced by an explicit "shared by `record_ancillary_income`" note (`ancillary-income.ts:9-10`).
- **Effect:** margin, caps, liability, dominance and standing are real mechanics, not display-only — the v1 "all helpers dead" hypothesis is disproven in current source. [[lat.md/enterprise-economics#Enterprise economics#Ancillary income]]
- **Fix:** none required; preserve these mechanics while fixing F-01/F-02 and pin their exact values in regression tests.

## F-09 — Medium — committed custom-hire evidence does not cover the strategy

- **Evidence:** `docs/reference/scripted-year-baseline.json` `mechanicScenarios[custom_hire]` records `targetValueFlowCents: 6000`, `ledgerBalanced: true` and `record_ancillary_income: OK` from `scripted.ts:1198-1206`, which supplies a caller rate and posts no offer. No `settledOfferIds`, `recordedThisPhaseCents`, `liabilityCents`, `standingHit`, standing scores or credit/NAV delta is recorded, and `runScriptedFarmYear` has no custom-hire lifecycle. `README.md:3` and `[[lat.md/validity-evidence#Validity evidence#Baselines]]` quote seed profits that disagree with the artifact's −470,673/+883,993/+1,511,275.
- **Effect:** no reproducible full-season proof that the offer gate, caps and penalties engage correctly; the only artifact depends on the F-01 seam. [[lat.md/validity-evidence#Validity evidence#Baselines]]
- **Fix:** add a `custom_hire` driver that posts offers, settles across phases, books a late job to a real neighbour after cap exhaustion, and commits cash/cap/standing/NAV deltas with a no-double-count assertion; regenerate the baseline prose from the artifact.

## F-10 — Info (limitation) — fixed-seed probe unreproducible under EIO

- **Evidence:** one probe was attempted with `FARMBENCH_DATA_DIR=/tmp/opencode/fb-v2-probe ./node_modules/.bin/bun run /tmp/opencode/v2-sales-probe.ts` covering `listTools`, `get_observation`, `record_ancillary_income` with and without an offer, `sell_forage` and `sell_product`. Four retries returned `error: EIO reading ".../src/farmbench/engine/facade.ts"` three times and `./node_modules/.bin/bun: Input/output error` once; `bun` is not on `PATH`. No dispatcher call completed.
- **Effect:** caller-price and cap-exhaustion findings are source-verified plus artifact-backed, not probe-backed; filesystem flakiness means a future rerun may differ. [[lat.md/validity-evidence#Validity evidence#Baselines]]
- **Fix:** none in product code; pin the absolute-bun probe command and retry policy in audit tooling and re-run when the mount is stable.

## Resolved since v1

- **v1 F-05 (stale `@intentional-unwired` header):** fixed — `src/farmbench/engine/ancillary-income.ts:9-10` now says the helpers are shared by `record_ancillary_income` and re-exported for API consumers.
- **v1 F-08 (ancillary exploit bot):** still synthetic — see F-06 (`validity/exploits.ts:414-417,525-528`).
- **v1 F-09 (no custom-hire artifact):** partly fixed — a `custom_hire` mechanic scenario with +6,000 cash now exists (`scripted.ts:1198-1206`; `docs/reference/scripted-year-baseline.json`); remaining gaps are F-09.
- **v1 F-10 (helpers wired):** confirmed still wired in current source — see F-08 (`finance.ts:1767,1785,1839,1841,1988`).
- **v1 F-07 (schema):** still open — see F-07 (`input-schema-fallbacks.json`; `docs/reference/tools/finance-32.json`).

## Recommended fix order

1. **F-01, F-07** — make a published offer mandatory for custom work and encode it in the closed schema; without this the offer gate and engine-price authority are optional.
2. **F-02** — stop cap exhaustion from cancelling late liability and standing, and emit penalty fields on every result path.
3. **F-03** — give the standing hit an economic channel (priced counterparty / neighbour standing) and surface it in observation.
4. **F-04** — make custom work discoverable on a fresh farm and publish real phase/season headroom in `Observation.sales.customHire`.
5. **F-05** — unify the revenue basis, bind capacity and validate costs.
6. **F-09, F-06** — rebuild the seeded driver/artifact through the real offer gate with cap/late/standing traces, and make `ancillary_ghost` drive the dispatcher; reconcile baseline prose.
7. **F-10** — re-run the fixed-seed probe when the mount is stable.
