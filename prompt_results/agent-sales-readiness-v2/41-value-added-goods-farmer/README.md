# Value-added goods farmer — agent sales readiness (v2 re-run)

**Lens:** finished cheese, butter, canned and cured goods have published prices and spoilage rejection.
**Persona:** an AI agent running one fixed-seed (`--seed 1`) 365-day season through the public tool
surface, with no live model provider.
**Scope:** the narrow value-added sales tech tree only — not the whole farming life.

**Constraints honoured:** no source files were modified outside this result folder; the test suite was
not run (operator compute constraint); runtime evidence is one targeted fixed-seed dispatcher probe,
not a full engine year.

## Verdict: READY-WITH-GAPS

The finished-good loop is real and works end to end on seed 1: a line can be built, a raw kg lot
processed, the finished lot sold in date at the engine register price, and an expired lot is refused
with `EXPIRED_PRODUCT` before any cash is posted. Cash and buyer standing both move.

The gaps are material rather than cosmetic:

- a **quarantined** raw lot can be processed and the finished good sold (probe: `+112,200c`), because
  neither intake nor the finished-good gate consults the shared hold/quarantine gate;
- the **butter** line is structurally loss-making at its published values (`−57.5c` per input kg
  *before* raw milk), and the whole line register is an uncalibrated engine constant table with no
  provisional/source/calibration entries;
- the **finished-good sale opportunity is invisible**: the sales projection is capped at 4 lots and
  pruned to a 900-character budget, and the row that would surface it advertises `sell_spot`, which
  refuses finished goods;
- **processing-line capital is a one-way door**: the structure-sale refusal names
  `decommission_processing_line`, but no such tool exists (probe: `NOT_FOUND`).

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Profiles, lines, batches, shelf life and alerts are exposed; the sale opportunity is not. |
| 2 | Lines | [02-lines.md](02-lines.md) | `PROCESSING_LINES` is the live authority, but butter loses money and no line is calibration-tracked. |
| 3 | Price helper | [03-price-helper.md](03-price-helper.md) | `finishedGoodPriceCentsPerKg` has live callers in five modules and sets the `sell_product` price. |
| 4 | Sale tool | [04-sale-tool.md](04-sale-tool.md) | `sellFinishedGoodLot` is private but reachable through `sell_product`; cash and standing settle. |
| 5 | Spoilage | [05-spoilage.md](05-spoilage.md) | `EXPIRED_PRODUCT` blocks before cash in every cash outlet; disposal waits for the Night pass. |
| 6 | Caller price | [06-caller-price.md](06-caller-price.md) | Caller price and grade are ignored and echoed; the engine register settles. |
| 7 | Probe | [07-probe.md](07-probe.md) | Fixed-seed dispatcher probe: in-date `+112,200c`; expired `0c`; disposal `−2,500c`. |
| 8 | Settlement and evidence | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) | Value lands in cash/NAV/standing, but payback spans ~4 to ~1,154 days across lines and no 365-day artifact covers the tree. |

Full severity-ranked list: [findings-and-fixes.md](findings-and-fixes.md).

## Probe

`probes/probe-value-added.seed1.ts` (run from the repo root with `bun run`) builds the real opening
farm with `createRun({ seed: '1' })`, drives the real dispatcher, and writes
`probes/probe-value-added.seed1.out`. It is not a test and not a scored run.

## Evidence labels

- **source-verified** — read in this checkout (file/symbol cited, live-caller chain).
- **runtime-probed** — executed here by the fixed-seed probe above.
- **committed-artifact** — committed doc/JSON artifact.
- **not-run** — the operator forbade the test suite; nothing here is a test result.
