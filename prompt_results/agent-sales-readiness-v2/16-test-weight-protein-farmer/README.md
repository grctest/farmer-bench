# 16 · The test-weight-protein farmer — agentic readiness audit

Lens: **test weight and protein bands must move price, and nitrogen-derived protein must reach settlement.**
FarmBench revision audited: working tree at `/workspace/farmer-bench` (single realism mode, 365-day season, 4 phases/day).
Evidence rule: every finding cites a `file#symbol` pair with its live-caller chain or a fixed-seed (`--seed 1`) probe with the observed result.
Tests were **not** run (operator constraint); probes were limited to deterministic CLI/engine reads.

## Verdict

**Not agent-ready for this lens.**

The sale machinery itself is honest (engine-derived quotes, caller prices refused, standing applied once), but the
quality→price chain the persona exists for is not reachable end-to-end on the shipped farm:

1. Every opening field is zoned, and zoned planting/harvest route to zone commit. The only harvest code that
   reads the barley N program, runs `maltingBarleyQuality`, and stamps `proteinPct` on a lot is the whole-field
   `applyHarvestCompletion`, which the scheduler explicitly skips for zoned D/E orders. A malting contract on a
   zoned lot therefore ends in `MALTING_SPEC_REQUIRED`; the elevator malting premium branch is never selected.
2. The observation slice that is supposed to expose lot grade, protein, test weight and the payable quote
   (`sales.saleableLots`) can never survive the 900-character sales budget: a single row is 917 characters.
3. The N program that feeds the protein formula is only recorded by the whole-field fertilize completion, which
   needs `field.cropStand`; zoned stands live in `field.zones[]`, so the record is never written.

The same mechanisms *do* work on a zone-less field (e.g. a newly leased parcel's field), so this is a
path-consistency failure rather than pure dead code. Test weight still moves price, but only through a narrow
grade band (`US No. 2` at 2% for low cumulative quality); `light test weight` is unreachable on the whole-field
path.

## Document index

| Doc | Stage | Verdict |
| --- | --- | --- |
| [01-orientation.md](01-orientation.md) | Orientation before sale | Partial: schedule is tool-only; saleable-lot slice is budget-pruned |
| [02-yield-and-protein-setup.md](02-yield-and-protein-setup.md) | Yield and protein setup | Partial: quality reaches yield, not the protein record |
| [03-nitrogen-to-protein.md](03-nitrogen-to-protein.md) | Nitrogen → protein | Broken on zoned fields; formula is a provisional surface |
| [04-grade-formation.md](04-grade-formation.md) | Grade formation | Partial: moisture/test weight yes, protein no; zoned path drops malting |
| [05-malting-band.md](05-malting-band.md) | Malting band | Broken on shipped path; premium exists only for whole-field lots |
| [06-public-sale.md](06-public-sale.md) | Public sale | Works: engine quote authoritative; spot pays no malting premium |
| [07-band-discrimination.md](07-band-discrimination.md) | Low vs high protein under seed 1 | Broken in shipped mode; real only on the unreachable whole-field path |
| [08-settlement-and-evidence.md](08-settlement-and-evidence.md) | 365-day settlement evidence | Cosmetic for protein; full-year probe impractically slow |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings | F1–F13 with exact fixes |

## Method

- Read the design docs named by the prompt (`lat.md/crops.md`, `enterprise-economics.md`,
  `nutrient-herd-detail.md`, plus the rest of the non-test `lat.md` set and `README.md`).
- Traced each stage in source with `grep`-verified live callers from the tool registry down to settlement.
- Ran fixed-seed probes through the public surface (`bun src/farmbench/cli.ts play --seed 1 --commands ...`)
  and through the engine (`createRun({seed:'1'})` + `buildObservation`/`buildSalesObservationSlices`) where
  the public surface has no inventory to act on. Probe transcripts and results are in
  [08-settlement-and-evidence.md](08-settlement-and-evidence.md).
- Did not run the test suite, golden tests, or a full 365-day run to completion. A scripted full-year probe was
  attempted and terminated after 600 s with no result (see F13/08).

## One-line operating instruction for a future agent on this build

Grow barley only on a zone-less field (lease a new parcel first), apply N while the barley stand is up, and use
`settle_elevator` or `settle_specialty_contract` (not `sell_spot`) if you want the protein band to pay.
