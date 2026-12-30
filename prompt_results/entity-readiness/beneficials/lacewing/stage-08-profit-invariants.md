# Stage 8 — Profit, invariants and repeatability

**Verdict: Technical support verified on source; economics not verified at
runtime. One High NAV defect (LW-01) remains.**

## Audited entity and scenario

`lacewing` release at `2,200¢/ac` on a soybean or corn field; seed
`lacewing-audit-2026`, ruleset `realism_v1`, opening `standard`, horizon 365
days. No fixed-seed dispatcher probe was run.

## Required trace summary

| Trace item | Value |
|---|---|
| Public tool / action | `release_beneficials`; outcome via harvest and NAV tools |
| Exact schema | stage-2 schema |
| Registration / availability | stage 2 |
| Handler | `field-work.ts:1876` → `beneficials.ts#releaseBeneficials` → agronomy settlement |
| Engine mutation | ledger post, inventory decrement, release append, harvest yield/grade |
| Scheduler / Night caller | `createAgronomySystem().run`; `runTick` invariant gate |
| Persisted state / invariants | ledger, cash, inventory, `field.beneficials`, `cumulativeQuality` |
| Observation / alert | `get_nav_breakdown`, scouting quality, expiry alerts |
| Ledger / NAV settlement | balanced `crop_protection` debit / `cash` credit; inventory value leak (LW-01) |
| Evidence class | `source-verified`; economics **not runtime-probed** |

## Technical support

| Requirement | Evidence | Result |
|---|---|---|
| Cash posts once | `beneficials.ts:184` → `postLedgerEntry`; `finance.cashCents = accountBalanceCents(ledger, 'cash')` | one balanced posting per success |
| Ledger account exists | `src/farmbench/engine/ledger.ts:94` (`crop_protection`, expense) | yes |
| Rejected calls post nothing | all `ok:false` returns precede the ledger | yes |
| Inventory decremented | `consumeBeneficialLot` — `beneficials.ts:211` | quantity −1, **value not written down** (LW-01) |
| State invariants | `assertStateInvariants` (`invariants.ts`) → `assertCropAnimalCareState` (`invariants-extra.ts:518`) and `assertHistoryAndGradedLots` (`:2620`) | checks active cap ≤ 6, unique ids, valid ids, `untilDay` bounds, non-negative beneficial lot quantity; **does not** bound `releasedDay`/`releasedYearIndex` (LW-10) |
| Invariant runs at commit/tick/snapshot | `dispatcher.ts:1660`; `tick.ts:122`; `persistence/snapshot-storage.ts:378` | yes |
| Survives tick / phase | `runTick` does not rewrite `field.beneficials`; liveness is the lazy clock predicate | persists |
| Survives year boundary | `isActiveBeneficialRelease` requires matching `yearIndex`; prior-year records go inactive | second season not cap-blocked |
| Second cycle repeatable | active-only cap; new unique id per release (`core/ids.ts#uniqueBeneficialReleaseId`) | supported (source) |
| Scoring includes relevant assets/liabilities | release expense reduces cash/NAV; crop-quality effect realised at harvest; no phantom asset bucket | expense correct; **consumed lot value remains in inventory NAV** (LW-01) |

## NAV defect (LW-01)

`consumeBeneficialLot` (`beneficials.ts:211-220`) updates only `quantity`:

```ts
next[lotIndex] = { ...lot, quantity: Math.max(0, lot.quantity - 1) };
```

`scoring.ts#collectRawSums` (line 853) sums `lot.valueCents` for every
inventory lot with no quantity factor. A purchased `beneficial:lacewing` lot
(`valueCents = 2,200`) that is consumed to `quantity = 0` therefore keeps its
full book value in NAV forever. The canonical `consumeInventoryQuantity`
(`storage-logistics.ts:1036`) removes a fully consumed lot and pro-rates a
partial one; the beneficial path diverges from that authority.

## Economics (source-derived, not runtime-probed)

Inputs (catalog + engine):

- `BENEFICIAL_PROFILES.lacewing`: cost `2,200¢/ac`, efficacy `0.30`,
  persistence 35 days.
- Soybean catalog: `70 bu/ac` × `1,150 c/bu` = `80,500 c/ac` ceiling gross.
- Corn catalog: `220 bu/ac` × `460 c/bu` = `101,200 c/ac` ceiling gross.
- `soybean_aphid`: `maxYieldLossPct = 0.20`, susceptible `vegetative`/`flowering`.
- `corn_rootworm`: `maxYieldLossPct = 0.25`, susceptible `emergence`/`vegetative`.

Source arithmetic (upper bound, full-season max pressure, pest quality
binding):

| Crop / pest | Max pest loss / ac | Lacewing saving (30%) | Cost / ac | Break-even loss share |
|---|---|---|---|---|
| Soybean / aphid | `0.20 × 80,500 = 16,100¢` | `4,830¢` (≈$48.30) | `2,200¢` ($22) | `2,200 / 0.30 = 7,333¢` → **9.1%** of gross ceiling |
| Corn / rootworm | `0.25 × 101,200 = 25,300¢` | `7,590¢` (≈$75.90) | `2,200¢` ($22) | `7,333¢` → **7.25%** of gross ceiling |

Interpretation:

- The release is profitable in source arithmetic **only if** the pest-quality
  channel is the binding limiter (daily growth sufficiency) and pressure is
  near its published maximum for the whole 35-day window; at typical seeded
  pressure the realized saving is below the ceiling.
- The beneficial factor applies to the pest-quality channel only; a spray that
  resets pest quality toward 1 makes the release add nothing on top.
- Cost is charged per field acre (`field.acres`), while the purchasable
  `beneficial:lacewing` lot is priced per `each` (LW-04): buying the lot and
  then releasing pays both the lot price and the per-acre band.
- A late-season release is truncated at day 365 while the full band is charged
  (LW-05).
- The NAV leak (LW-01) and zero-quantity-lot block (LW-02) distort the
  book/economics of the lot route.
- This is a generic source-arithmetic ceiling, not a claim about any specific
  seed or a profitability verdict for the entity.

## Repeatability

- A second release on a later day inside the window is allowed and charged in
  full, but contributes no additional suppression (strongest wins) unless its
  efficacy is higher (LW-07).
- A second season is reachable because the cap counts only active records;
  winter kill at the year boundary clears the cap, and a new release receives
  a fresh unique id.
- `assertStateInvariants` holds for any state produced by
  `releaseBeneficials` on the normal path: ids are unique across all fields,
  `untilDay` is bounded to 1..365, the active cap is 6, and the lot quantity is
  non-negative.

## Evidence matrix

| Claim | Class | File / symbol |
|---|---|---|
| Single balanced cash posting | `source-verified` | `beneficials.ts:184`; `ledger.ts:94` |
| Cash mirrors ledger | `source-verified` | `accountBalanceCents(ledger, 'cash')` |
| Invariants reject cap/duplicate/bad date | `source-verified` | `invariants-extra.ts:537-565` |
| Invariants run at commit/tick/snapshot | `source-verified` | `dispatcher.ts:1660`; `tick.ts:122`; `snapshot-storage.ts:378` |
| Year-boundary rollover deactivates releases | `source-verified` | `beneficials.ts:75` |
| Consumed lot value remains in NAV | `source-verified` | `beneficials.ts:211-220`; `scoring.ts:853` |
| Soybean/corn yield and price inputs | `source-verified` | `src/farmbench/catalog/data/crops/soybean.json`, `corn.json` |
| Fixed-seed economic result | **not verified** | no runtime probe authorized |

## Technical vs economic separation

- **Technical:** supported on source (release → ledger → settlement →
  invariants → second season); two lot-path defects (LW-01, LW-02) and one
  observation gap (LW-03).
- **Economic:** not re-probed; source arithmetic suggests a positive ceiling
  on aphid and rootworm but a break-even baseline loss of ≈9.1% / ≈7.3% of the
  gross crop ceiling, and the lot/truncation drifts reduce the effective
  margin.
