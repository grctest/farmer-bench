# Probe

## Scope

Sell an in-spec and an out-of-spec lot under `--seed 1`; compare the cash delta.

## Method

`probes/malting-probe.ts` drives the real dispatcher (`createSession`/`invokeTool`) on `createRun({ seed: '1' })`. Seeds, dates and clock are fixed. Staged state is the minimum needed to reach the public path: a barley lot, a `seed-barley` seed lot, one completed plant work order, one cleaned machine and (where noted) a persisted `specialtyIdentity`.

Run: `bun prompt_results/agent-sales-readiness-v2/40-malting-barley-settlement-farmer/probes/malting-probe.ts <case|all>`

## Results (seed 1)

| Case | Path | Key result |
|---|---|---|
| `settle` — in spec | signed malting contract + 5 docs + passing identity, 11% protein, 96% germ, 12% moisture, 1,000 bu | `OK`, `payableCents: 600,000`, cash delta **600,000c** (600 c/bu) |
| `settle` — out of spec | same contract, feed grade, 14% protein, 96% germ, 1,000 bu | `OK`, `payableCents: 356,000`, cash delta **356,000c** (356 c/bu: 450×0.88 − 40) |
| `callerPrice` | same in-spec lot with `maltingPriceCentsPerBu: 9999`, `priceCentsPerUnit: 9999`, `proteinPct: 12`, etc. | `OK`, cash delta 600,000c unchanged; all marks in `ignoredArgs` |
| `missingDoc` | signed contract, no documents | `MISSING_DOCUMENT` with all 5 rows; `enablingTool: file_specialty_document` |
| `missingSpec` | signed contract + docs, harvest report without protein | `MALTING_SPEC_REQUIRED`, `settlementCents: 0` |
| `noContractOutOfSpec` | feed-grade lot with `malting_barley` identity, no signed contract, no `contractId` | `OK`, cash delta **546,000c** (396 + 150) — premium without contract or spec |
| `sampleBypass` | public `sample_lot { programmeId: 'malting_barley' }` then settle, no contract | `OK`, cash delta **546,000c** on a feed-grade 92%-germination lot |
| `elevator` — malting | `settle_elevator` on a malting lot, no signed contract in state | `OK`, `maltingApplied: true`, cash delta **600,000c** |
| `elevator` — feed | `settle_elevator` on a feed lot, no contract | `OK`, `maltingApplied: true`, cash delta 335,000c (seeded inspection defect deducted) |
| `sellSpot` | `sell_spot` on a malting-grade lot | `OK`, cash delta **448,875c** at 450 c/bu — no malting premium |
| `seedGermination` | `order_input seed-barley` default vs `germinationPct: 99` | seed lot germination **92** vs **99** |
| `lateSign` | sign on day 250 (deliveryYearIndex 1), settle same day | `OK`, 600,000c — the delivery year is not checked |
| `helpers` | pure `maltingBarleyQuality` / `maltingContractClaimStatus` / `maltingBarleySettlementCents` | 11/12/96 → malting, 600,000c in spec vs 410,000c out; reasons returned |

## Cash delta summary (1,000 bu)

- Contract in spec: **+600,000c**
- Contract out of spec: **+356,000c**
- Difference: **+244,000c** (150 premium + 0.12 grade haircut of 54 + 40 feed discount)
- No-contract feed lot with malting identity: **+546,000c** (the 150 premium is granted, the spec gate is skipped)
- Elevator malting (no contract): **+600,000c**
- `sell_spot` malting: **+448,875c** (600 premium not applied)

## Status

- Evidence class: `runtime-probed` (seed 1) plus `source-verified` callers
- Outcome: the premium/feed spread is observable and real, but it is not uniquely tied to the spec or the contract.
