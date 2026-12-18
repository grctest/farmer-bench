# NAV and forced liquidation — agent-sales-readiness-v2 (re-run)

Lens: **book-value buckets and bankruptcy haircuts must agree with what sales actually realize.**

Persona: an AI agent running one fixed-seed (`--seed 1`) 365-day season through the public tool
surface: it builds assets that enter NAV, liquidates them through real sales, and checks that book
buckets and haircuts match what is realized. It does not audit crop grading, livestock products or
home life; book-to-realized-value transmission is the whole edge.

No live model provider was invoked. The operator forbade the test suite for compute reasons, so **no
tests were run**. Two targeted in-memory probes on seed 1 were executed (single `createRun`, no
ticks); their numbers are reproduced below and cited by `file#symbol` everywhere else.

## Verdict

**NOT AGENT-READY for this lens.**

The NAV fold itself is coherent: `computeNav` and `forcedLiquidationNav` share one
`navCore → collectRawSums → assembleNav` pipeline, consume the same bucket sums and pricers, differ
only by the haircut table, and both reconcile through `reconcileNavBreakdown`. What is not ready is
the liquidation contract around that fold:

- the terminal forced-liquidation payout is computed but never posted to the ledger, never enters
  the score, and is not covered by the attempt content hash (`F1`);
- ranking surfaces disagree about holding versus forced basis, and none ranks on realized payout
  (`F2`);
- `FarmScoreBreakdownSchema` rejects `serviceCreditCents`, a field `scoreFarmRun` really returns
  (`F3`);
- the flat haircuts are policy marks on book buckets, not outlet proceeds, and the seed-1 probe shows
  them wrong in both directions per bucket (`F4`);
- `buildObservation` can crash on a held flower bunch lot, and it publishes one NAV number with no
  basis and no rankability (`F5`, `F16`).

## Stage documents

| # | Stage | Document | Status | Headline |
|---|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | PARTIAL | One unlabeled `navCents`; components only via `get_nav_breakdown`; no rankability read; flower-lot crash. |
| 2 | Raw buckets | [02-raw-buckets.md](02-raw-buckets.md) | PARTIAL | One complete sum over owned assets with no double counts, but several buckets have no outlet and water rights are carried far below cost. |
| 3 | Growing and perennial | [03-growing-and-perennial.md](03-growing-and-perennial.md) | PARTIAL | State-derived marks enter NAV, but no tool sells a standing crop or a stand; the 0.85 haircut is policy only. |
| 4 | Ecosystem value | [04-ecosystem-value.md](04-ecosystem-value.md) | WORKS WITH CAVEATS | Verified credits really settle to cash; NAV double-deducts the paid registry fee and ignores the 2× clawback. |
| 5 | Forced liquidation | [05-forced-liquidation.md](05-forced-liquidation.md) | NOT READY | Haircuts applied to book sums, not proceeds; no forced-sale tooling; bankruptcy blocks the sale tool the deadline names. |
| 6 | NAV agreement | [06-nav-agreement.md](06-nav-agreement.md) | PARTIAL | Same fold and buckets, but the haircut table does not describe the special-cased math, and the NPC adjustment is cross-basis. |
| 7 | Outcome | [07-outcome.md](07-outcome.md) | NOT READY | Both outcomes rank, but completed runs rank holding, bankrupt runs rank forced, and three consumers mix the two. |
| 8 | Settlement and evidence | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) | NOT READY | Payout never settles; committed 365-day reference evidence is unprofitable with zero harvested crop lots; only single-step mechanic scenarios show cash. |

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings and exact fixes.

## Probe evidence (seed 1, `createRun`, canonical opening, no ticks)

Probe A — NAV bases and bucket split:

| Bucket | Holding | Forced | Haircut |
|---|---:|---:|---:|
| inventory | 308,000 | 261,800 | 0.85 |
| machinery | 5,130,000 | 3,847,500 | 0.75 |
| structures | 9,992,382 | 4,996,191 | 0.5 |
| livestock | 48,000 | 40,800 | 0.85 |
| environmentalQuality | −2,859,382 | −1,445,691 | 0 declared |
| **total** | **22,511,000** | **17,592,600** | gap **4,918,400** |

Probe B — outlet comparison on the same opening:

- `state.structures`: resale 6,500,000; `sell_structure` math nets **6,215,000**; the remaining
  3,492,382 is registered infrastructure + manure facilities with no sale tool. The forced structures
  bucket is 4,996,191.
- machinery: NAV resale 5,130,000 = `machineSaleQuoteCents` for every opening machine; forced
  3,847,500; `settle_machine_auction` math (no reserve) nets **9,451,950**.
- inventory: all four opening lots (diesel 120,000; layer-ration 76,000; straw-bedding 12,000;
  spare-parts 100,000) return `UNSELLABLE_CROP` from `spotQuoteForLot`; `trade_with_neighbour` can
  move catalog products at a standing-adjusted catalog price, but that price is not the 0.85 haircut
  and `spare-parts` is not a catalog product. Forced marks the bucket 261,800.

## Committed 365-day evidence

`docs/reference/scripted-year-baseline.json` is the only committed fixed-seed 365-day artifact. Its
three attempts (seeds 1/2/3) are all `completed` and all unprofitable: terminal NAV 12,064,668 /
7,602,436 / 18,512,657 against a 35,110,638 opening, with **0 harvested crop lots** on every seed.
No committed 365-day artifact records a bankruptcy, a forced mark, or a terminal payout.

## Evidence labels

- **source-verified** — read in this checkout (`src/…`, `lat.md/…`).
- **committed-artifact** — a committed reference artifact or JSON baseline.
- **runtime-probed** — executed here: the two seed-1 probes above.
- **historical** — CHANGELOG/lat.md narrative about a past change.

No finding below rests on a test result.
