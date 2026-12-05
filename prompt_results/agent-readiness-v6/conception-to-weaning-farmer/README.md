# 90 — Conception-to-weaning farmer audit

## Verdict

**Partially functional**

- **Technical support: Partially functional.** The chain
  breed → gestation (Night) → calving/dystocia → colostrum → wean → gated
  sale is source-verified end-to-end for sheep/swine within 365 days, with a
  single authoritative sale gate across outlets. For cattle, a fresh breeding
  cannot reach weaning inside one 365-day season by published constants
  (283d gestation + 180d minimum wean age = 463d — source-derived arithmetic,
  C-03). The named `mortalityCheck` is a caller-less compatibility shim
  (C-01, High, still open; live mortality runs elsewhere). Natural-calving
  birth movement rows overstate head (C-04).
- **Economic viability: Not verifiable (source-only).** Service/assist fees,
  survival deltas, premiums, and sale receipts are all priced in source, but
  no managed-vs-neglected paired run was executed. Generic reference losses
  (`README.md:3`, committed-artifact) do not establish this persona.

## Evidence basis

Full prompt §§1–6; §1 `lat.md/` glob-enumerated (59 direct files,
tests/cache excluded), focus reads: `livestock-systems.md` (Genetics and
breeding, Nutrition and growth, Welfare and husbandry, Movement/processing,
Advanced reproduction), `livestock.md`, `nutrient-herd-detail.md`,
`community-welfare.md` (Animal care), `finance*.md`, `scoring.md`,
`invariants.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md` leads;
root `README.md`/`CHANGELOG.md`. `lat locate` sample queries returned no
sections; direct reads used (`verification.md`). Trace: registry → schemas →
availability → validate/normalize → invoke → livestock handlers → engine →
Night tick → observation → ledger/NAV → invariants, grep-verifying callers
(`mortalityCheck` zero callers; `dailyMortality`/`colostrumMortalityInputs`
live). **Runtime not re-probed.** Claims: source-verified (SV),
source-derived arithmetic, committed-artifact, historical. Seed 1 proposals only.

## Index

| Stage | Document | Gate summary |
|---|---|---|
| 1 Orientation | `01-orientation.md` | Functional |
| 2 Conception | `02-conception.md` | Functional (caller gestationDays correctly ignored) |
| 3 Gestation | `03-gestation.md` | Functional; `daysBred` is the clock authority |
| 4 Calving | `04-calving.md` | Functional (assisted + unassisted dystocia both live) |
| 5 Neonatal | `05-neonatal.md` | Functional; C-01 shim beside live path |
| 6 Weaning & sale gates | `06-weaning-and-sale-gates.md` | Partial (C-03 cattle horizon, C-04 movement head, C-05 processing herd pick) |
| 7 Profit | `07-profit.md` | Not verifiable source-only |
| Rankings/fixes | `findings-and-fixes.md` | C-01…C-06 with exact fixes + +/- regressions |
| Method record | `verification.md` | — |

## Prior-note reconciliation (source-first)

- C-01 still open, confirmed at owner: `mortalityCheck`
  (`livestock.ts:175-185`) self-describes as "Compatibility shim"; grep over
  `src/**` finds only the definition and a comment
  (`livestock-tick.ts:3`). Live neonatal mortality: `dailyMortality`
  (`livestock-reserves.ts:196`, caller `livestock-tick-helpers.ts:426`) and
  `colostrumMortalityInputs` (`livestock-tick.ts:1244`). Not re-reported as a
  live-engine failure — it is dead-code/misdirection at High per prompt rank.
- C-02 partially closed, confirmed: `calvingDue.dueDay` published with
  `forecastOnly` (`observe-views.ts:2521-2540`). Residual first-match/species
  selection issues are C-06 (Low), not a re-report of C-02.
- Hatchery/scratch-file item (C-04 in footer) reduced 5→3 files: not
  re-verified here (out of this persona's chain) and not re-reported.
