# The ecosystem program `eco-water-quality` (single-program entity audit)

Audit date: 2026-12-29. Re-derived from the current source tree only.

## Verdict

**Fully functional** (source-verified; every finding implemented and
regression-tested in `tests/unit/entity-readiness/programs-eco-water-quality.test.ts`).

- **Technical support:** the whole loop now runs end-to-end. A completed
  `fertilize` work order writes the operations-log entry the verification gate
  accepts (`EWQ-01`), a filed current-year soil test satisfying the sampling
  gate backs the `soil_test` measurement, `verify_ecosystem_credits` returns
  `OK` with `status: 'verified'` and `creditsIssued = 12 × acres × (1 − derived
  uncertainty)`, and `settle_ecosystem_credits` (or either Night pass) posts
  the payment once. Stacking, permanence, multi-year re-settlement and NAV are
  enforced through one state-bound path.
- **Economic result:** catalog arithmetic — 250¢/acre registry fee at
  enrollment; 12 credits/acre-year priced at 900¢/credit (≈ 10,800¢/acre-year
  gross at 0% uncertainty; the water-quality soil-test floor applies a 5%
  haircut: 456 credits / 410,400¢ on 40 acres). A 3-year annual contract
  grosses ≈ 32,400¢/acre (≈ $324) less 250¢. These are catalog arithmetic plus
  unit-test evidence, not a full fixed-seed 365-day dispatcher run.

## Evidence classes used

| class | used | meaning |
|---|---|---|
| source-verified | yes (all findings) | read directly from current `src/` and `lat.md/` |
| runtime-probed | yes (post-implementation) | targeted `bun test` regression suite; no full fixed-seed dispatcher run |
| committed-artifact | no | no committed run output relied on |
| historical | no | no prior report relied on for current status |

## Stage results

| # | Stage | Status | Findings (all implemented and verified) |
|---|---|---|---|
| 1 | Catalog identity | Pass | — |
| 2 | Eligibility | Pass | EWQ-05 (crop authority is the field stand) |
| 3 | Enrollment | Pass | EWQ-02 (term/permanence), EWQ-03 (multi-year overlap, field-year once key), EWQ-05 |
| 4 | Evidence authority | Pass | EWQ-01 (corroboration gate), EWQ-06 (state-derived uncertainty, invalidated soil-test analytes), EWQ-07 (observation evidence count), EWQ-14 (stale tests), EWQ-15 (contract-end gate) |
| 5 | Payment, permanence, stacking | Pass | EWQ-03, EWQ-04 (multi-year settlement), EWQ-08 (`reversal_pct`), EWQ-09 (post-permanence cancel), EWQ-10 (one Night price authority), EWQ-11 (observation hint), EWQ-12 (read-tool NAV), EWQ-13 (scoring NAV fallback) |

Implementation status for every EWQ finding, with files, symbols and test
evidence, is appended to [findings-and-fixes.md](findings-and-fixes.md).

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [stage-1-catalog-identity.md](stage-1-catalog-identity.md)
- [stage-2-eligibility.md](stage-2-eligibility.md)
- [stage-3-enrollment.md](stage-3-enrollment.md)
- [stage-4-evidence-authority.md](stage-4-evidence-authority.md)
- [stage-5-payment-permanence-and-stacking.md](stage-5-payment-permanence-and-stacking.md)

## Method

- Source-first: `TOOL_REGISTRY` → `providerVisibleTools` / `exportToolSchemas` →
  `availableToolsForState` → `validateToolArgs` / `normalizeToolArgKeys` →
  `invokeTool` → handler → engine mutation → scheduler/Night → observation →
  ledger/scoring → invariants.
- `lat.md/finance.md`, `lat.md/marketing-channels.md#Ecosystem markets`,
  `lat.md/environmental-systems.md#Manure application`,
  `lat.md/enterprise-economics.md#Ancillary income`,
  `lat.md/compliance-trade.md#Compliance filings`, `lat.md/tool-catalog.md`,
  `lat.md/tool-plumbing.md`, `lat.md/tools.md`, root `README.md` and
  `CHANGELOG.md` were read first.
- Finding IDs use the `EWQ-nn` prefix. The prompt's remaining caveats (EW-01
  double payment, EW-02 one-year in-season contract, overlapping records,
  caller-declared uncertainty, NAV quirks) are re-derived below as EWQ-02,
  EWQ-03, EWQ-04, EWQ-06, EWQ-12/13.
