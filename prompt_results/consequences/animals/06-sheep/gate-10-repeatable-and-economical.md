# Gate 10 — Repeatable and economical

**Verdict: Partially functional.**

## Trace tuple

| Element | Evidence (source-verified) |
|---|---|
| Public tool / schema | Full sheep cycle over 365/730 d: buy → graze/feed → chores → shear → lamb → sell/cull → restock. |
| Registration / availability | Live handlers; no harness fault observed statically. |
| Handler | The sheep handlers in Gates 1–9. |
| Engine mutation | Every cycle writes persistent state; `mortalityDebt` and `parasiteLoad` carry between seasons. |
| Scheduler / Night caller | `runNightDomainPasses` runs the species/predation/incident/gestation passes every season. |
| Persisted state | `woolLastShearYearIndex` (year-indexed); `herd_id` persists; `WOOL-<year>-<herdId>` unique per (year, herd); `paddock` rest state persists. |
| Observation / alert | Alerts are recomputed each season; overdue-shear is absent (F-02). |
| Recovery action | Same paid recovery in season 2; a second cycle starts from persisted health/care/parasite/mineral state. |
| Buyer / disposal gate | Same gate season 2. |
| Ledger / NAV | All postings once; support cost (feed/mineral/chore/vet) is separate from realized sheep/lamb/wool economics. |
| Exact symbols | `livestock-breeding.ts#advanceHerdGestation`; `animal-enterprises.ts#shearWool`; `scoring.ts#scoreFarmRun`. |
| Evidence class | **source-verified**. |

## Repeatability checks

- Sheep flock ids persist; `WOOL-<yearIndex>-<herdId>` is unique per year so a
  second season mints a new lot id (`WOOL-1-<herdId>` next year) without
  colliding with `WOOL-0-<herdId>`.
- `woolLastShearYearIndex` blocks a duplicate clip in the same year only; a new
  year re-enables shearing (correct).
- A second season reaches terminal state without a zero-division / missing
  catalog fault on the read paths walked here.
- Support cost is separate from economic viability: feed/mineral/chore/vet
  costs are posted and visible; `computeNav` mixes holding and forced-liquidation
  marks; seed 1 standard runs reach a terminal state.
- **Risk**: default-seed profitability of a sheep-only enterprise is not
  asserted here (no runtime probe), and `shear_wool`'s zero cost (F-05) biases
  second-season economics slightly upward.

## Gate verdict

**Partially functional** — the cycle repeats and settles without a harness
fault, but the season-boundary economics inherit the open gaps (F-01, F-02,
F-04, F-05, F-10).
