# Stage 7 — Profit

**Verdict: Not verifiable.** No fixed-seed 365-day run was executed (no dispatcher probe
authorized), so no claim is made that the persona reaches terminal state, posts a profit, or
recovers from a guard failure. Invariants and settlement wiring are source-verified; the
economics are source-derived arithmetic that bounds the upside well below the release cost.
Neither seed 1 nor generic reference profitability is asserted for this persona.

Context (recorded, not run): seed `'1'`, ruleset `realism_v1`, opening `standard`, horizon 365
days / 1,460 ticks, cash 10,000,000c + operating line 5,000,000c.

## Evidence matrix

| Gate | Evidence | Class | Verdict |
| --- | --- | --- | --- |
| Exposed sale/settlement tools | `harvest_field`, `sell_spot`, `settle_elevator`, `get_nav_breakdown` are provider-visible in their phases | source-verified | Pass |
| Reachable from a release plan | a planted corn/soybean stand → release → agronomy quality → harvest lot → sale, with no hidden gate | source-verified | Pass |
| Executed settlement | `createAgronomySystem` writes `pestQuality` (`agronomy.ts:2033`); harvest lot mint in `crop-completion-harvest.ts`; sale outlets enforce their gates | source-verified | Pass |
| Effective on yield/NAV | `cumulativeQuality` drives yield/grade/value; NAV `inventory` sums `lot.valueCents` (`scoring.ts:771-775`) | source-verified | Pass (magnitude unmeasured) |
| Settles once | release posts one balanced entry (`beneficials.ts:185-197`); ledger `assertLedgerBalanced` guards every state check; NAV buckets count lots once | source-verified | Pass |
| Durable across tick/phase/year | active predicate + nightly recompute keep expired releases neutral (`beneficials.ts:75-84`, `greenhouse-climate.ts:510`) | source-verified | Pass |
| Invariants pass for every release shape | active cap, unique ids, date bounds (`invariants-extra.ts:485-513`), lot quantity ≥0 (`:2319-2326`) | source-verified | Pass |
| Second cycle works | new-season release accepted because cap counts active only (resolved M-61-3) | source-verified | Pass |
| Economic viability | no paired fixed-seed run; source-derived upside is a fraction of cost | source-verified arithmetic + not verifiable | **Not established (BI-04)** |

## Complete trace

| Trace element | Reading |
| --- | --- |
| Tool / exact schema | `release_beneficials` (`field_work`, `M/A/E`, required `fieldId/field_id` + `beneficialId/beneficial_id`), `scout_field`, `harvest_field`/harvest work order, `sell_spot`/`settle_elevator`, `get_nav_breakdown`. |
| Registration / availability predicate | all provider-visible via `providerVisibleTools`; sale tools carry their own standing/label gates outside this strategy's seam. |
| Handler | release (`field-work.ts:1730-1797`) → `releaseBeneficials`; harvest completion and sale handlers consume persisted quality/lots. |
| Engine mutation | release record + `crop_protection`/`cash` posting (`beneficials.ts:185-216`); quality accrual (`agronomy.ts:2033`); harvest lot mint; sale cash/receivable posting. |
| Scheduler / Night caller | `createAgronomySystem` per-field pass (`agronomy.ts:1691+`); Night finance composes the remaining postings; `advanceGreenhouseNight` recomputes under-cover counter (`labor-system.ts:544`). |
| Persisted state / invariants | releases, quality history, graded lots, ledger; `assertStateInvariants` → `assertCropAnimalCareState` (`:141`) and `assertExpansionState` (`:148`). |
| Observation / alert | release view, expiry alerts, harvest summary, NAV breakdown reads. |
| Ledger / NAV settlement | one release expense; harvest revenue/grade on sale; `computeNav` via `collectRawSums` (`:765-782`) and `forcedLiquidationNav` with haircuts; `terminalSettlementPayout` posts only on the forced basis (`lat.md/scoring.md:29`). |
| Exact source symbols | `src/farmbench/engine/scoring.ts#scoreFarmRun`, `#computeNav`, `#collectRawSums`, `#forcedLiquidationNav`, `src/farmbench/engine/ledger.ts#assertLedgerBalanced`, `src/farmbench/engine/crop-completion-harvest.ts` (harvest settlement), `src/farmbench/engine/agronomy.ts#createAgronomySystem`. |

## Source-derived economics (bounded, not a run)

For a 40-acre field with one release:

- **Cost:** `40 × costCentsPerAcre` cash = 72,000c (lady beetle), 88,000c (lacewing),
  104,000c (parasitic wasp), 80,000c (predatory mite). A lot, if bought, adds its per-each price
  but its book value is never expensed (BI-01), so NAV is overstated by that amount.
- **Benefit channel:** `withBeneficials(q) = 1 − (1 − q) × factor` (`agronomy.ts:1060-1061`).
  Max daily pest-category recovery is `(1 − 0.7) × (1 − 0.6) = 0.12` (non-outbreak) for the
  strongest profile, on pressured days inside a 25–35 day window. That category is one of several
  sensitivity-weighted quality inputs and is integrated over the season; the resulting
  cumulative-quality delta is a small fraction of a percent of potential value.
- **Break-even:** would require the release to lift harvested revenue by ~1,800–2,600c/acre.
  The bounded best case for a single release is far smaller; multiple releases do not compound
  because `strongest = Math.max(...)` (beneficials.ts:373), so six releases buy duration, not a
  larger per-day factor.
- **Conclusion:** the source math does not establish profitability for this persona. It also does
  not prove unprofitability on a specific seed, because grade-band discontinuities and market
  prices were not run. This is why the economic result is **Not verifiable**, not "unprofitable".

## Guard / repeatability notes

- A second release cycle is structurally available: earlier-year records are filtered from the
  cap and ids are globally unique, so the next season is not locked.
- The post-close guard path is the one place a legal sequence becomes a harness fault (BI-03).
- No committed regression drives `createAgronomySystem`/harvest with a release against a control;
  a future disconnect between `fieldPestSuppression` and settlement would not be caught (BI-04).

## Findings touching this stage

BI-01 (Medium), BI-03 (High), BI-04 (Medium).
