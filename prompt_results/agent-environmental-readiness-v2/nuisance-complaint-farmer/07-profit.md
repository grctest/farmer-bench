# Stage 7 — Profit

Question: does a fixed-seed 365-day year reward good neighbourship and punish complaints?

## What works

- **source-verified** a complaint docks standing, standing prices the NAV book, and the book is read in both bases; the dock is persistent because nothing decays standing back to neutral (community.ts:549-573; scoring.ts:629-653).
- **source-verified** `respond_to_complaint` gives the agent a priced way to restore part of a dock (tools/registry/community.ts:1769-1900), and `file_complaint` lets it answer a neighbour.
- **committed-artifact** a paired lens now exists: `nuisance-complaint-farmer` is registered (lifecycle-drivers-environmental.ts:1110-1113) and its committed result is `deltaCents: 224000, pass: true` on seed 3 (docs/reference/scripted-year-baseline.json:871-879).
- **source-verified** a `nuisance_complaint` lifecycle driver exists with a provisional 0.3-3x band (lifecycle-drivers.ts:234-239, 417-421).

## Gaps

- The lens only patches all neighbours' standing (95 vs 15) for one day via `neighbourTransform` (lifecycle-drivers-environmental.ts:348-358, 577-591). The committed delta equals exactly 7 neighbours × 80 points × 400 cents/point = 224,000c, i.e. the NAV book alone; no complaint is filed or answered and no price/terms channel moves (NF-11).
- The `nuisance_complaint` driver only lowers neighbours to standing 40 at opening and otherwise runs the generic scripted year against the generic band, with no complaint count or standing metric, so it cannot falsify "complaints are cosmetic" (lifecycle-drivers.ts:852-858).
- Default complaint economics are small: a typical six-point complaint is 2,400c on a farm whose opening NAV is in the tens of millions, and the committed scripted reference attempts are all unprofitable by millions of cents. The full seven-neighbour standing range is ±140,000c (NF-1).
- No multi-week paired complaint→response lens exists, so whether neighbourship is profitable over a season is still unmeasured (F3 residual).

## Fix

- Add a lens that stages a real complaint (event or `file_complaint`), then either responds or neglects, runs at least several weeks with settlement steps, and records NAV plus the terms multiplier and standing delta.
- Give the `nuisance_complaint` driver a metric (complaints recorded, standing lost) beside its NAV band, or replace its generic band with a calibrated one.
- Once NF-1 has a default settlement channel, regenerate the reference artifact and re-check the 224,000c book-only delta.

## Evidence

**committed-artifact** the lens delta; **source-driven inference** for the book-only composition (7 × 80 × 400). No runtime probe was run.
