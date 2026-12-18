# Stage 12 — Profit, invariants and repeatability

Result: **not verifiable** for economic profitability (no runtime probe; and a
three-year bearing horizon makes an in-year grape sale impossible).
Technical support for NAV/invariants is source-verified; repeatability is argued
from pure guards, not from a run.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | `get_nav_breakdown`, `get_perennial_status`, `get_field_status` expose value and block state; no vineyard-specific economics tool. | source-verified |
| Reachable | NAV reads are phase `*`; block actions are `M/A/E`. | source-verified |
| Executed | No dispatcher/365-day run was performed by this audit. | not probed |
| Effective | NAV `structures` bucket + write-down converges to structure resale; cash/inventory post once at sale/removal (source-verified arithmetic). | source-verified |
| Observable | `get_nav_breakdown` publishes holding/forced bases and bucket labels; status publishes salvage vs establishment. | source-verified |
| Settled/durable | `assertStateInvariants` runs each validated tick and persisted read; block shape is checked in `invariants-extra.ts:530-547`. | source-verified |
| Repeatable | Guards are persisted on field/block; a second year sees the same `establishedYearIndex`, history and structure. | source-verified (guard logic) |

## Complete trace

- **Year-1 (365-day) path, source-derived.** Establish on a free field with
  cash ≥ 2,200,000¢/ac → one `equipment`/`cash` posting and a
  `PERENNIAL-<field>` structure at resale = establishment cost. Prune in the
  345–60 window (28,000¢/ac) and thin in 110–170 (26,000¢/ac) once each.
  `harvestBlock` always returns `NOT_BEARING` (age 1 < 3) → no `FRUIT` lot, no
  sale, no `recordBlockYield` real row. NAV holds the block as a capital asset;
  removal credits resale once. This is a **capital/NAV play**, not a harvest
  season (source-verified arithmetic).
- **Multi-year (not run).** In year `established + 2`, age reaches 3, and a
  harvest can mint `FRUIT-<field>-<year>`; `sell_perennial_fruit` settles it at
  book value. The bearing gate, history bound and once-per-year field stamp are
  persisted, so age/history/structure survive a tick, phase and year boundary
  (source-verified logic, not runtime-probed).
- **Invariants.** `engine/state/invariants.ts#assertStateInvariants` hub checks
  ledger cash vs `finance.cashCents`, id uniqueness, bounds;
  `invariants-extra.ts#assertCropAnimalCareState` checks the perennial block.
  There is no invariant tying a block to exactly one `PERENNIAL-` structure
  (PG-12).
- **Technical support vs economics.** Technical support: yes for the capital
  loop; no in-year monetization for grape. Economic viability: **not established** —
  no fixed-seed vineyard economics lane was run, and one seed cannot establish
  entity profitability. The provisional fast-bearing tag belongs only to
  strawberry (`FAST_BEARING_PERENNIAL_PROVISIONAL`), never to grape
  (source-verified).
- **Committed artifact caveat.** The prior report in this folder and
  `docs/reference/scripted-year-baseline.json` are dated evidence; neither
  proves today's source behavior and neither was re-probed.

## Regressions

- Positive (not run): a year-2 grape attempt establishes, prunes, thins,
  harvests, sells and removes with a balanced ledger and a stable invariant
  sweep across two year boundaries.
- Negative (not run): a single-year attempt never mints a grape lot or sale;
  a repeated harvest, duplicate lot, stale structure or pledged outlet is
  refused without state corruption.
