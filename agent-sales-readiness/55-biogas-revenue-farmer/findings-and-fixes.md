# Findings and fixes — biogas-revenue farmer

Severity-ranked findings from a source-verified audit of the herd/power-gated digester value flow. Every section-4 symbol was opened in source and its callers traced across `src/` and `tests/`, through registry assembly, dispatcher guards and scoring. One fixed-seed probe was attempted and **succeeded** (no `EIO` occurred), reproducing `docs/reference/scripted-year-baseline.json`; the driver has no biogas calls, so runtime biogas settlement remains source- and unit-test-verified. No live model provider was used. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **High** | Flat 400,000c biogas revenue cannot repay 6,000,000c capital within 365 days; one year is −2,000,000c NAV. | 4, 5, 8 |
| F-02 | **High** | `DIVERSIFIED_RESALE_SHARE` only sets book resale value; no digester sale realizes cash on disposal. | 5 |
| F-03 | Medium-High | Digestate applications are unbounded/non-idempotent; day/year stamps are write-only. | 6 |
| F-04 | Medium-High | No biogas driver or counterfactual; the profitable reference year never calls a digester tool. | 8 |
| F-05 | Medium | Power gate is inert by default (`powerAvailable` returns true with no seam) and not observable as a boolean. | 1, 2 |
| F-06 | Medium | `buildObservation` surfaces digester count but not revenue terms; digester opportunity overstates its gate. | 1 |
| F-07 | Medium | No manure feedstock moves into the digester; herd scales digestate but not biogas revenue. | 3, 4 |
| F-08 | Low | Caller-supplied `priceCents` is silently ignored rather than explicitly rejected. | 7 |
| F-09 | Low | Baseline prose in `README.md` and `validity-evidence.md` contradicts the now-all-profitable artifact. | 8 |
| F-10 | Info (works) | Build gate, settlement, digestate soil effect, NAV/resale wiring, tool reachability and price authority are real. | all |
| F-11 | Info (probe) | Fixed-seed probe ran and matched baseline; brief's expected EIO did not occur, but biogas is not exercised. | 8 |

---

## F-01 — High — one-year digester economics are NAV-destructive

- **Evidence:** `buildDigester` charges 6,000,000c and appends a 3,600,000c structure (`src/farmbench/engine/diversified-enterprises.ts:695,720-730`), and returns `navDeltaCents = 400_000 + 3_600_000 - 6_000_000 = -2_000_000` (`:740-743`). `settleBiogasRevenue` posts a flat 400,000c (`:708,771-779`). `computeNav` values structures at haircut 1 (`src/farmbench/engine/scoring.ts:477-482,518-533`); forced liquidation uses 0.5 (`:497-504`). No profitability floor or digester counterfactual exists in `scripts/check-reference-year.ts` or the V-gates ([[lat.md/validity#Calibration and performance]]).
- **Effect:** an agent that correctly plays the persona's strategy ends its only season 2,000,000c worse in NAV than one that never builds; the payback (~5 years after resale) is outside the 365-day horizon. The mechanic is real but cannot "turn a profit" here.
- **Fix:** lower digester capital, raise the flat annual payment, or model a multi-year payout/revenue stream that lands within one season; add a seeded `digester_vs_control` counterfactual asserting terminal NAV is not worse, and enforce a published profitability floor.

## F-02 — High — resale share never becomes cash

- **Evidence:** `DIVERSIFIED_RESALE_SHARE = 0.6` (`diversified-enterprises.ts:173`) feeds `structure.resaleValueCents` (`:728`) → `collectRawSums` (`src/farmbench/engine/scoring.ts:343-346`) → NAV (`:518-533`). `retire_enterprise target=digester` (`src/farmbench/tools/registry/diversification.ts:383-404`) removes the structure and record with no ledger posting. No `sell_structure` tool exists; `sell_machine` (`src/farmbench/tools/registry/machinery.ts:477`) is machine-only.
- **Effect:** the 3,600,000c book resale value can be observed and scored but never realized, so the "disposal sale" part of the lens has no settlement.
- **Fix:** add a `sell_digester`/`sell_structure assetId` route that posts cash at a published condition factor, credits other income, clears the digester record and returns realized proceeds; make `retire_enterprise` either route through it or return `realizedProceedsCents: 0` explicitly. [[lat.md/enterprise-economics#Diversified enterprises]]

## F-03 — Medium-High — digestate is unbounded and non-idempotent

- **Evidence:** `applyDigestate` writes `lastDigestateDay/YearIndex` only outside night (`diversified-enterprises.ts:829-834`); both fields are declared at `src/farmbench/engine/state/field-state.ts:193-194` but have no reader in `src/` or `tests/` (full-repo grep). Each call adds `max(1, round(head*0.02))` kg/ha N via `applyNutrients` (`:822-827`; `src/farmbench/engine/soil.ts:568-577,629-670`) and `head*0.5` kg/ha residue (`:828`). NAV's soil-quality factor is clamped at 1.1 (`scoring.ts:253-282`).
- **Effect:** repeated same-day calls stack nutrients and residue with no rejection, minting book value up to the clamp and mutating physical state without feedstock consumption.
- **Fix:** reject `ALREADY_APPLIED` on same year/day, add an annual per-digester N cap derived from herd size, expose the stamps in observation, and add a regression test asserting the second call is rejected. [[lat.md/environmental-systems#Manure storage and valorization]]

## F-04 — Medium-High — no biogas driver or counterfactual evidence

- **Evidence:** `src/farmbench/runner/scripted.ts` contains only `sell_spot` (`:604`) and `sell_product` (`:623`); it never builds or settles a digester. `docs/reference/scripted-year-baseline.json:14-45` therefore records crop/livestock profit only. [[lat.md/agent-readiness#Sales and valuation prompts]] says the sales prompt set "is not yet run" into `agent-sales-readiness/`.
- **Effect:** no committed fixed-seed artifact shows cash, receivables, NAV or soil N moving through the biogas loop, so the strategy's profitability and settlement cannot be evidenced from artifacts.
- **Fix:** add a `biogas_revenue_year` lifecycle driver publishing seed-1 cash/NAV/soil-N deltas, and a counterfactual vs a no-digester control. [[lat.md/validity-evidence#Baselines]]

## F-05 — Medium — power gate inert by default and unobservable

- **Evidence:** `powerAvailable` returns `true` when `extendedSystems.power` is absent (`src/farmbench/engine/power-system.ts:52-57`), which is the standard opening state; `buildDigester` checks it at `diversified-enterprises.ts:680-690`. `Observation.infrastructure.power` is `null` with no seam (`src/farmbench/engine/observe.ts:709-714,1053-1055`), and `buildObservation` never calls `powerAvailable`. The gate is reachable only after `reportGridOutage`/`reportStormGridOutage` (`:60-88,161-171`).
- **Effect:** the persona cannot perceive a passing power state, and the gate never blocks a normal run, so "power-gated" is true in code but vacuous in practice.
- **Fix:** publish an explicit `powerAvailable` boolean and reason in the observation; add a seeded test where an outage blocks the build until `buy_automation assetKind=generator_auto_transfer` restores supply. [[lat.md/land-water#Farm utilities]]

## F-06 — Medium — orientation omits revenue terms; opportunity gate is loose

- **Evidence:** `Observation.diversified` is counts only (`src/farmbench/engine/observe.ts:650-655,2032-2035`); revenue terms require `get_enterprise_status` (`diversification.ts:223-268`). The `digester` opportunity says `requires: 'a qualifying herd'` (`src/farmbench/engine/profit-opportunities.ts:193-197`) but `opportunityAvailable` accepts `livestock.length > 0 || fields.length > 0` (`:375-376`), and the observation slice caps at 8 (`observe.ts:45`).
- **Effect:** an agent relying on one observation cannot price the contract, and a zero-head field-only farm is nudged toward a build that will be rejected with `SCALE_NOT_MET`.
- **Fix:** include `capitalCents`/`annualRevenueCents` in `Observation.diversified`; change the digester availability predicate to `head >= DIGESTER_MIN_HEAD` and raise its relevance.

## F-07 — Medium — no physical feedstock flow

- **Evidence:** `buildDigester` reads herd head only to gate and to fill `structure.capacity` (`diversified-enterprises.ts:664,724-726`); `settleBiogasRevenue` reads only `annualRevenueCents`/`lastSettledYearIndex` (`:749-801`); `DigesterState` (`:145-153`) has no feedstock field. `applyDigestate` scales N/residue with head (`:822-828`) but biogas revenue is a fixed literal (`:708`).
- **Effect:** "routes manure into it" is not a real action; herd size changes one output (digestate) but not the sale, which may surprise an agent optimizing herd size for revenue.
- **Fix:** add a bounded annual feedstock store fed from `manure-storage.ts#dailyManureKg`, surface it in status/observation, and either scale a capped share of revenue by feedstock or rename the mechanic to "flat-payout, herd-gated". [[lat.md/environmental-systems#Manure storage and valorization]]

## F-08 — Low — caller price ignored rather than rejected

- **Evidence:** biogas handlers read no args (`src/farmbench/tools/registry/diversification.ts:153,178`) while `priceCents` is a permitted generated-schema key (`src/farmbench/tools/input-schema-fallbacks.ts:342`; `src/farmbench/tools/registry.ts:214-231`). Crop sales explicitly reject caller marks in `settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts:101-107,154-186`).
- **Effect:** engine-price authority holds, but the agent gets `OK` with no indication its price was discarded, so it cannot learn the contract rules from tool feedback.
- **Fix:** reject `priceCents`/`revenueCents` with `VALIDATION_ERROR` for biogas tools or echo `data.ignoredArgs`, and expose a `biogasQuoteCents` read before the sale. [[lat.md/enterprise-economics#Enterprise economics#Chains and sale paths]]

## F-09 — Low — baseline prose contradicts the artifact

- **Evidence:** `README.md:3-5` calls the scripted driver "not reliably profitable across fixed seeds"; [[lat.md/validity-evidence#Baselines]] says "profitable on one of the three seeds" and later "unprofitable on all three seeds". `docs/reference/scripted-year-baseline.json:14-45` records all three profitable (seed 1 `+240,167c`, seed 2 `+1,400,425c`, seed 3 `+1,761,889c`).
- **Effect:** an agent using the docs to set expectations cannot trust the stated baseline, and the profitable reference may be misattributed to strategies the driver never uses.
- **Fix:** update the prose to match the JSON, and state explicitly that the reference year excludes diversified enterprises.

## F-10 — Info (verified working, no fix required)

- `buildDigester` herd gate, `SCALE_NOT_MET`/`INSUFFICIENT_FUNDS`/`ALREADY_BUILT` rejections, capital ledger posting and structure creation are live (`diversified-enterprises.ts:660-746`); enabling tools exist for every rejection.
- `settleBiogasRevenue` posts a real cash/other-income ledger entry, recomputes `finance.cashCents` and stamps once-per-year settlement (`:749-801`); the unit test covers both accept and duplicate rejection (`tests/unit/engine/diversified-enterprises.test.ts:87-90`).
- `applyDigestate` reaches `applyNutrients` and raises soil N and residue for one application (`:804-837`; `tests/unit/engine/diversified-enterprises.test.ts:91-98`).
- `DIVERSIFIED_RESALE_SHARE` reaches NAV via `structures[].resaleValueCents` (`scoring.ts:343-346,518-533`) and forced-liquidation basis (`:497-504`).
- Tool exposure and commit chain: `diversificationToolEntries` (`diversification.ts:30`) → `TOOL_REGISTRY` (`registry.ts:168`) → `invokeToolCore` (`dispatcher.ts:881,937,1308,1368`); dry-run clones only when requested (`dry-run.ts:60-68`).
- Phase clock 1460 ticks and deterministic streams ([[lat.md/simulation#Phase clock]], [[lat.md/simulation#Determinism]]); the probe reported `ticks: 1460` and an exact baseline hash match.

## F-11 — Info (probe outcome and its limit)

- The brief anticipated `EIO reading ".../src/farmbench/core/rng.ts"`; on this single attempt with `node_modules/.bin/bun` 1.3.14 the probe **ran successfully** — `run completed`, `finalHash b5ec822f…`, `navCents 21374167` — matching `docs/reference/scripted-year-baseline.json:16-23`. No failure is fabricated.
- The limitation is coverage, not availability: the driver calls no digester tool, so there is no runtime evidence of build-gate settlement, caller-price rejection or digestate soil mutation. Those remain source- and unit-test-verified only.
- **Fix:** add the biogas driver described in F-04 and re-run it with `--seed 1` once runtime access is confirmed.

## Recommended fix order

1. **F-01, F-02** — make one season economically non-destructive and give the resale share a real cash settlement; without these the persona cannot profit or dispose.
2. **F-03, F-07** — make feedstock and digestate physically bounded and idempotent so the loop cannot be gamed or double-applied.
3. **F-04** — build the biogas lifecycle driver/counterfactual and publish seed-1 cash/NAV/soil-N deltas as the evidence artifact.
4. **F-05, F-06** — expose power availability and revenue terms in observation and tighten the opportunity gate so the agent can plan from one read.
5. **F-08, F-09** — make caller-price rejection explicit and reconcile baseline docs with the committed JSON.
