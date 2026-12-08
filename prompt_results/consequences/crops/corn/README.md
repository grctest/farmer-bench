# Consequence audit — corn (`corn`)

## Scope

Entity: field corn, catalog id `corn`. Source-first audit of what follows neglected, delayed,
mistimed, unharvested or mis-stored corn. No source, test, catalog or `lat.md` file was modified;
nothing was executed.

## Run identity

- Seed `42` (shared audit brief). The prompt's seed 1/2/3 sweep was **not re-probed**.
- Ruleset `standard`, opening scenario "standard diversified farm", observability `full`,
  livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`.
- Horizon `365` days; `730` days for year-boundary claims.
- Runtime behaviour: **not re-probed**. All material claims are **source-verified** unless labelled
  otherwise. No `bun test`, lint, typecheck, `lat check` or model provider was run.

## Evidence classes used

- **source-verified** — read in current source at the cited `file:line`.
- **committed-artifact** — taken from a committed document or catalog value without re-running it.
- **historical** — prior-audit knowledge only (none available in this workspace).
- **runtime-probed** — none.

## Overall verdict

**Partially functional.**

### Technical support

The core corn loop is implemented and reachable end to end: catalog definition
(`src/farmbench/catalog/data/crops/corn.json`), planting with window/warning and frost override
(`registry-work-order-planting.ts:757-796`, `:1335-1490`), GDD/stage advance and frost/heat kill gates
(`agronomy.ts:1772-1914`), harvest with moisture/shatter settlement
(`crop-completion-harvest.ts:357-608`), storage/Night spoilage
(`drying.ts:388-419`, `market-system.ts:415`), and graded sale (`market-sale-paths.ts:474`,
`elevator.ts:916`). The consequence gaps are in carryover/penalty accounting, not in the basic loop.

### Economic result

Corn is economically real (yield ceiling 220 bu/ac, 460¢/bu, continuous-corn penalty 5–15%).
However, an unharvested corn stand is not priced into next-year fitness, and a mature stand can be
terminated for free or harvested in a later year, so the neglect cost is weaker than the design
claims.

### Enhancement pass

- Overall verdict: **Partially functional -> Partially functional** (unchanged; no new Critical or
  High blocker found, the core loop remains reachable).
- Finding counts: **4 confirmed / 2 corrected / 0 invalidated / 1 new** (see
  `findings-and-fixes.md#Enhancement pass summary`).
- Material deltas: C-04 undercounts the continuous-corn streak rather than resetting it; C-06 is
  also wrong about the hot-day count (`HEAT_DOME_REQUIRED_HOT_DAYS = 1`); C-02's window fix must
  live in the zoned harvest path because `createZonedHarvestWorkOrder` returns before the gate and
  the warning. No runtime probe was run.

## Coverage matrix verdict

| Dimension | Verdict |
|---|---|
| Immediate damage | Supported (frost/heat/drown kill gates, harvest losses) |
| Delayed degradation | Supported (daily quality product, shatter/delay losses) |
| Propagation | Partial (rotation/pathogen via `refinedRotationQualityFactor`, shared bins) |
| Persistence | Partial (stand persists across year; marker/penalty not wired) |
| Observation | Partial (alerts exist; not fully traced here) |
| Paid recovery | Partial (replant path exists; `replantEconomics` advisory) |
| Valuation/refusal | Supported (`settledLotPriceCents` → `buildSettlementTicket`) |
| Settlement | Supported (`computeNav`, ledger postings) |

## Files

- `gate-01-triggerable-and-reachable.md` … `gate-10-repeatable-and-economical.md`
- `causal-chain-matrix.md`
- `findings-and-fixes.md`
- `verification.md`

## Coverage caveats

- The prompt's 365/730-day scenarios were not executed; arithmetic claims are source-derived.
- I did not exhaustively trace every observation alert or every sale outlet; those gates are marked
  partial where unproven.
- Catalog provenance for corn is `confidence: low` for calendar, GDD, seeding and economics, so the
  magnitudes are estimates rather than calibrated truth.
- Standard-mode fields carry opening zones, so harvest bookings take the zoned path
  (`registry-work-order-harvest.ts:263-265`). The whole-field harvest settlement traces in this
  report (moisture/shatter/delay) therefore describe the legacy path; the zoned path's narrower
  settlement is filed in detail as NEW-01 in the dry-bean report of this batch.
