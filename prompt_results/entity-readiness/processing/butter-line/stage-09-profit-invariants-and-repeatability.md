# Stage 9 — Profit, invariants and repeatability

## Question

Reconcile a fixed-seed year for `butter` through 4,500,000¢ capital, processing
labour, spoilage and the 9,500¢/kg sale; repeat a second season to prove lines and
stock persist; and report technical support and economics separately.

> **Evidence class**: all numbers below are **source-derived arithmetic** from the
> published constants. No fixed-seed dispatcher run was performed (no operator
> authorization), so runtime success is **not** claimed.

## 1. Per-batch source arithmetic

| Item | Formula | Butter value |
|---|---|---|
| Raw input | milk catalog 19¢/lb × 2.2046226 | 41.89¢ per raw kg |
| Labour | 9 min/kg × 25¢/min (`VALUE_ADDED_LABOUR_CENTS_PER_MINUTE`) | 225¢ per raw kg |
| Energy | `energyCentsPerKg` | 260¢ per raw kg |
| Input + labour + energy | — | 526.89¢ per raw kg |
| Yield | `yieldRatio` | 0.045 |
| **Cost per output kg** | 526.89 / 0.045 | **11,708.6¢** |
| **Register sale per output kg** | `salePriceCentsPerKg` | **9,500¢** |
| **Gross margin per output kg** | 9,500 − 11,708.6 | **−2,208.6¢** |

Even excluding the raw milk value, labour + energy are
`(9×25 + 260) / 0.045 = 10,777.8¢` per output kg against 9,500¢ — a
−1,277.8¢/kg loss on every conforming batch. The `PROCESSING_LINES` comment that
each price "recover[s] the raw input plus labour/energy … leaving a modest margin"
is false for `butter`.

## 2. Fixed-seed year (proposed, not executed)

Recorded persona configuration: seed `farmbench-seed-butter-001`, ruleset
`realism_v1`, scenario `reference`/standard (10,000,000¢ opening cash,
`scenario.ts:80`), horizon 365 days (yearIndex 0→1).

| Line item | Per day (180 kg raw → 8.1 kg butter) | Per 365 days |
|---|---|---|
| Raw milk opportunity cost | 7,540¢ | 2,752,100¢ |
| Processing labour | 40,500¢ | 14,782,500¢ |
| Energy | 46,800¢ | 17,082,000¢ |
| **Total cost** | **94,840¢** | **34,616,600¢** |
| Revenue at 9,500¢/kg (`sell_product` / direct_local) | 76,950¢ | 28,086,750¢ |
| **Operating result — register price** | **−17,890¢** | **−6,529,850¢** |
| Revenue via direct_csa at standing 50 (22% × 0.5 = 11%, −45¢/kg channel labour) | 85,050¢ | 31,043,250¢ |
| **Operating result — CSA standing 50** | **−9,790¢** | **−3,573,350¢** |
| Revenue via direct_csa at standing 100 (22%, −45¢/kg) | 93,514.5¢ | 34,132,792.5¢ |
| **Operating result — CSA standing 100 (best case)** | **−1,325.5¢** | **−483,807.5¢** |

- Capital: 4,500,000¢ (`buildProcessingLine`) = 45% of standard opening cash.
- **One-season result**: the best-case operating line is negative even at maximum
  direct-channel standing, so the line cannot pay back any of its 4,500,000¢ capital
  in 365 days. At the fixed register price the season loses about 6.53M¢ of
  operating cash plus the 4.5M¢ capitalised structure.
- **One spoiled batch** (45 days held past production, full 8.1 kg / 94,840¢ book):
  60% write-down = 56,904¢; `dispose_expired_finished_good` writes off the remaining
  37,936¢ and pays 2,500¢, for a 97,340¢ NAV loss from that single day's output.

## 3. Invariants and durability

| Check | Source symbol | Evidence class | Result |
|---|---|---|---|
| Caps | `assertValueAddedState` (`invariants-extra.ts:1030`) | source-verified | `lines ≤ MAX_PROCESSING_LINES(6)`, `batches ≤ MAX_PROCESSING_BATCHES(24)`, unique line/batch ids, produced day 1..365, `shelfLifeDays ≥ 1`, processed kg ≤ capacity |
| Sequence monotonicity | `:1053-1098` | source-verified | `batchSequence ≥ highest live VAL-BATCH id`; `lineHighWater` bounded |
| Tick survival | `runTick` (`tick.ts:83`) | source-verified | validates invariants after the tick; night passes run inside `labor-system.ts` |
| State durability | `extendedSystems.valueAdded` | source-verified | lines, batches, `batchSequence`, `lineHighWater`, `processedDayKey`, `processedTodayKgByLine` live on the persisted state |
| NAV once | `computeNav` (`scoring.ts:1141`), `collectRawSums` | source-verified | structures bucket counts the line at `resaleValueCents`; finished lots count in `inventory`; no second value-added bucket |
| Ledger balance | `postLedgerEntry` | source-verified | build: structures debit / cash credit; batch: inventory debit / cash credit; spoilage: losses debit / inventory credit; disposal: losses + cash credit/inventory credit — all balanced |
| Second-season continuation | persisted seams above | source-verified | a second 365-day run resumes the same lines, batches and high-water marks; production-day ordinals span the year boundary without ambiguity |
| Repeat cycle economics | H-01 arithmetic | source-verified | every additional batch repeats the negative margin; spoilage only worsens it |

## 4. Technical vs economic result

- **Technical support: functional (source-verified).** The full loop is wired and
  guarded: build → batch → mint → age → spoil → gate → sell → dispose, plus
  observation, alerts, invariants and NAV/ledger settlement. Remaining technical gaps
  are M-01 (no idempotency key), M-02 (expiry recovery hints), M-04 (no `sell_product`
  lot selector) and the Low drift items.
- **Economic viability: negative at the published parameters.** Butter's register
  price repairs only 81% of its labour+energy cost and 81% of its raw+labour+energy
  cost; no supported outlet price makes a conforming batch profitable. This is a
  calibration defect, not an agent-strategy problem.

## Status

- **Outcome: technically functional, economically not viable (source-verified).**
- Evidence class: `source-verified` only; runtime unprobed.
- **Finding H-01**: re-calibrate the butter register price (or express
  `labourMinutesPerKg`/`energyCentsPerKg` per output kg) and add a per-line gross
  margin assertion.
