# Stage 8 — Profit, invariants and repeatability

**Verdict: Technical support verified on source; economics not verified at
runtime.**

## Audited entity and scenario

`lady_beetle` release at 1,800¢/ac on a soybean field; seed
`lady-beetle-audit-2026`, ruleset `realism_v1`, opening `standard`, horizon
365 days. No fixed-seed dispatcher probe was run.

## Required trace summary

| Trace item | Value |
|---|---|
| Public tool / action | `release_beneficials`; settlement observed through harvest and `get_nav_breakdown` |
| Exact schema | stage-2 release schema |
| Registration / availability | stage 2 |
| Handler | `field-work.ts` handler → `beneficials.ts#releaseBeneficials` → `agronomy.ts#fieldPestQuality` at harvest |
| Engine mutation | ledger post; inventory decrement; release append; harvest yield settlement |
| Scheduler / Night caller | harvest settlement in the agronomy system; `runTick` invariant gate |
| Persisted state / invariants | ledger, cash, inventory, `field.beneficials`, stand quality; `assertStateInvariants` at commit/tick/snapshot |
| Observation / alert | `get_nav_breakdown` cash/expense movement; scouting yield/quality reads |
| Ledger / NAV settlement | balanced `crop_protection` debit / `cash` credit; NAV via cash/ledger equity; harvest value via standing quality |
| Evidence class | `source-verified`; economics **not runtime-probed** |

## Technical support (settlement and durability)

| Requirement | Evidence | Result |
|---|---|---|
| Cash posts once | `beneficials.ts#releaseBeneficials` → `postLedgerEntry` debit `crop_protection` / credit `cash`; `finance.cashCents = accountBalanceCents(ledger, 'cash')` | posted once per successful release; rejected calls post nothing |
| Ledger balance / NAV | `crop_protection` is an expense account (`ledger.ts:94`); NAV folds cash and ledger state via `scoring.ts#computeNav` | expense reduces cash and therefore NAV |
| Inventory posts once | `consumeBeneficialLot` decrements exactly one matching lot unit | yes |
| State invariants | `assertStateInvariants` (`invariants.ts:256`) calls the beneficial check in `invariants-extra.ts:537` (cap, unique ids, valid id, `untilDay` in range) | runs at dispatcher commit, `runTick`, snapshot write/read, manifest read |
| Survives tick / phase | `runTick` (`tick.ts:83`) does not rewrite `field.beneficials`; lazy clock predicate | persists |
| Survives year boundary | `isActiveBeneficialRelease` requires `releasedYearIndex === clock.yearIndex`; `advancePhase` rolls `yearIndex` at day 365 | prior-year releases go inactive; second season is not cap-blocked |
| Repeatable second cycle | cap counts active only; new release gets new unique id | supported (source) |
| Scoring includes the asset/liability | no new asset bucket; the expense is in ledger equity; the suppressed standing quality is realised through harvest yield and lot value | no double-count, no phantom asset |

## Economics (source-derived, not runtime-probed)

Inputs from the catalog and engine:

- `BENEFICIAL_PROFILES.lady_beetle`: cost `1800` c/ac, efficacy `0.35`,
  persistence `30` days.
- `soybean` catalog: yield ceiling `70 bu/ac`, base price `1150 c/bu`
  (`src/farmbench/catalog/data/crops/soybean.json:59-70`).
- `soybean_aphid`: `maxYieldLossPct = 0.2`, susceptible stages
  `vegetative`/`flowering`.

Arithmetic (maximum upper bound):

- Ceiling gross value per acre = `70 bu × 1150 c = 80,500 c/ac`.
- Maximum aphid loss without control = `20% × 80,500 = 16,100 c/ac`.
- Lady beetle suppression share = `0.35` (before the 0.4 floor).
- Maximum saved value = `0.35 × 16,100 = 5,635 c/ac` (≈ $56.35/ac).
- Release cost = `1,800 c/ac` ($18/ac).
- Break-even baseline loss = `1,800 / 0.35 = 5,143 c/ac`, i.e. about `6.4%`
  of the ceiling gross value.
- At the floor-quality scenario (`pestQuality = 0.8`), suppression lifts it to
  `1 - 0.2 × 0.65 = 0.87`, a 7 percentage-point recompense; the same ≈$56/ac
  ceiling saving applies.

Interpretation:

- A 40-acre field costs `72,000 c` ($720). The ceiling saving is `≈225,400 c`
  ($2,254) *if* aphid pressure reaches the 20% yield ceiling for the entire
  active window and the stand is in a susceptible stage. Typical pressure is
  seeded and lower, and yield is also reduced by water/nutrient/heat stress,
  so realised returns will be below that ceiling.
- Because the stored model applies the beneficial factor only to the pest
  quality channel *and* no spray reset is present, the release is a pure
  substitute for an insecticide on aphid pressure, not a bonus on top of a
  successful spray (when a spray resets quality to 1, the release adds
  nothing).
- **Year-boundary truncation (L-01)** lowers the realized window below 30 days
  for late releases while the full `1,800¢ × acres` is charged; an agent
  releasing after day 336 receives a strictly shorter window for full price.
- **Lot double-charge (L-02)** means the buy-then-release path pays the
  catalog `each` price (1,800¢ for one unit) in addition to the per-acre band
  if an agent pre-bought the same lot.
- This is a generic source-arithmetic ceiling, not a profitability claim for
  any given seed or for the entity.

## Repeatability caveats

- A second release of the same beneficial on a different day inside the 30-day
  window is allowed (only same-day duplicates are blocked) but does not add
  suppression because `beneficialSuppression` takes the strongest active
  release. It can extend the window, but an agent may pay the full per-acre
  band for a day or two of extra coverage. Recorded as **L-03 (Low economic
  trap)**.
- A second season is blocked only by the cap while old records are active;
  winter kill at the year boundary clears the cap.

## Evidence matrix

| Claim | Class | File / symbol |
|---|---|---|
| Single balanced cash posting | `source-verified` | `beneficials.ts#releaseBeneficials`; `ledger.ts:94` |
| Cash mirrors ledger | `source-verified` | `accountBalanceCents(ledger, 'cash')` in `beneficials.ts` |
| Invariants reject cap/duplicate/date abuse | `source-verified` | `invariants-extra.ts:537`; `invariants.ts:256` |
| Invariant runs at commit and tick | `source-verified` | `dispatcher.ts:1660`; `tick.ts:122` |
| Year-boundary rollover resets active releases | `source-verified` | `clock.ts:140`; `beneficials.ts:75` |
| Soybean yield/price inputs for break-even | `source-verified` | `src/farmbench/catalog/data/crops/soybean.json` |
| Prompts' arithmetic (70 bu × $11.50 × 20% × 0.35 vs $18/ac) | `source-verified` | derived from the above |
| Fixed-seed economic result | **not verified** | no runtime probe authorized |

## Technical vs economic separation

- **Technical**: supported on source (all gates reach a real settlement path,
  invariants hold, second season is reachable).
- **Economic**: not re-probed; source suggests a positive ceiling but a real
  break-even threshold of ~6.4% baseline aphid loss, with two pricing drifts
  that can reduce or erode margin.

