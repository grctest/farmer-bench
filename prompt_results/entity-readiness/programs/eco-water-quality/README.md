# The ecosystem program `eco-water-quality` (single-program entity audit)

Audit date: 2026-12-29. Re-derived from the current source tree only.

## Verdict

**Not functional** (source-verified impossibility).

- **Technical support:** the protocol breaks at the evidence gate. A legitimate,
  completed `fertilize` work order leaves an operations-log entry with
  `filedByAgent: false`; `ecosystemFieldPracticeEligible` forwards that flag to
  `evaluatePracticeEvidence`, which only accepts `filedByAgent === true`. The
  only writer that sets `filedByAgent: true` (`fileOperationsLog`) refuses a
  work order that already has a machine entry (`ALREADY_FILED`). Every
  `eco-water-quality` verification therefore ends `rejected` with
  `no_filed_practice:nutrient_management` before any credit is issued, so no
  payment, clawback or NAV entry is reachable. Catalog identity, eligibility
  and enrollment gates do resolve.
- **Economic result:** not observed. Source-derived arithmetic only: the
  catalog charges 250¢/acre at enrollment and prices 12 credits/acre-year at
  900¢/credit (≈ $108/acre-year at 0% uncertainty). No runtime probe was run,
  so no revenue, cash or NAV outcome is claimed.

## Fixed audit configuration (recorded, not probed)

- seed: `fixed-eco-water-quality-audit`
- ruleset: `realism_v1`
- opening scenario: `crops-only-year` (two-field corn/soybean calendar)
- horizon: 365 days (one crop year)

No fixed-seed dispatcher probe was executed in this pass; runtime behaviour is
marked **not re-probed**.

## Evidence classes used

| class | used | meaning |
|---|---|---|
| source-verified | yes (all findings) | read directly from current `src/` and `lat.md/` |
| runtime-probed | no | no dispatcher run, no `bun test`, no live model provider |
| committed-artifact | no | no committed run output relied on |
| historical | no | no prior report relied on for current status |

## Stage results

| # | Stage | Status | Blocking / notable findings |
|---|---|---|---|
| 1 | Catalog identity | Pass (source-verified) | — |
| 2 | Eligibility | Pass (source-verified) | EWQ-05 (caller-labelled `cropId`) |
| 3 | Enrollment | Partially functional | EWQ-02 (term rewrite), EWQ-03 (overlap guard) |
| 4 | Evidence authority | Not functional | EWQ-01 (corroboration gate contradiction) |
| 5 | Payment, permanence, stacking | Blocked by stage 4 | EWQ-03, EWQ-04, EWQ-09, EWQ-10 |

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
