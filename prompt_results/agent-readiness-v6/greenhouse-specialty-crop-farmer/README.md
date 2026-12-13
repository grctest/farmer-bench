# Greenhouse / protected high-value crop farmer - agentic readiness audit (v6)

Prompt: `prompts/scenario-prompts/07-greenhouse-specialty-crop-farmer.md`

Fixed setup: seed `42`, ruleset `realism_v1`, opening scenario "standard diversified
farm" (standard difficulty: $100,000 opening capital,
`src/farmbench/engine/run-config.ts#FALLBACK_STARTING_CAPITAL`), horizon 365 days.
**Runtime not re-probed** (no dispatcher probe authorized). Claims are
**source-verified** unless marked otherwise.

## Overall verdict

**Partially functional.**

- **Technical support: partially functional.** The protected-cultivation stack is
  real in source: `build_protected_structure` records a capital asset on the field,
  the structures ledger and `extendedSystems.protectedStructures`
  (`src/farmbench/engine/protected-cultivation.ts#buildProtectedStructure`), the
  greenhouse climate seam enables/sets/scouts/services with a Night pass
  (`src/farmbench/engine/greenhouse-climate.ts#advanceGreenhouseNight` called from
  `src/farmbench/engine/labor-system.ts:557`), transplants are raised and consumed by
  the normal planting work order (`src/farmbench/engine/transplants.ts#raiseTransplants`,
  `#useTransplantBatch`), and postharvest lines process real lots into `*-GRADED` lots
  with dated shelf life (`src/farmbench/engine/postharvest.ts#processHarvestLot`).
  Gaps: nightly energy and scouting are silently waived when cash is short (GRH-06),
  and there is no protected-cultivation margin view (GRH-01).
- **Economic viability: not established.** No fixed-seed protected-cultivation run
  exists or was executed; structure/line capital and nightly energy repayment are
  unproven (GRH-01).

## Index

| Document | Contents |
|---|---|
| `01-orientation.md` | Stage 1 - discovery and status surfaces |
| `02-capital-setup.md` | Stage 2 - protected structures and climate |
| `03-transplants.md` | Stage 3 - nursery batches and planting |
| `04-planting-and-tending.md` | Stage 4 - planting, scouting, beneficials, spray gates |
| `05-harvest-postharvest.md` | Stage 5 - harvest, lines, grading, storage |
| `06-sale-and-profit.md` | Stage 6 - direct/spot/specialty channels, NAV, repeatability |
| `findings-and-fixes.md` | Ranked findings with exact fixes and regressions |
| `verification.md` | Fixed setup, verified / not verified, queries, environment |

## Finding counts

Critical 0 - High 1 - Medium 0 - Low 1

## Prior finding IDs re-checked

- GRH-01: **still open (High)** - no protected-cultivation enterprise margin or
  capital-repayment observation exists (exhaustive symbol grep).
- GRH-03: **resolved** - `greenhouseDiseaseFactorForDay` is projected with sticky
  counts in `manage_greenhouse action=status`
  (`src/farmbench/tools/registry/greenhouse.ts`).
- GRH-05: **resolved** - `transplantAlerts` is published by
  `manage_greenhouse action=status` (`src/farmbench/tools/registry/greenhouse.ts`).
