# Honey farmer (apiary only) - agentic readiness audit (v6, current source)

Prompt: `prompts/scenario-prompts/06-honey-farmer.md`

Fixed setup: seed `42`, ruleset `realism_v1` (the only ruleset), opening scenario
"standard diversified farm", horizon 365 days (four-phase clock). **Runtime not re-probed**
(no dispatcher probe authorized in this batch). Every claim below is
**source-verified** unless labelled otherwise; committed artifacts and prior audits are
used only as leads.

## Overall verdict

**Partially functional.**

- **Technical support: partially functional.** The apiary loop is real in source: one
  `manage_bees` entry (`src/farmbench/tools/livestock/apiary.ts:46`), a daily apiary tick
  (`src/farmbench/engine/bees.ts#createApiarySystem` wired in
  `src/farmbench/engine/systems.ts:197`), colony updates
  (`src/farmbench/engine/bees.ts#updateColony`), pollination contracts with once-keyed
  booking deposits and tick-time settlement, an Evening-only harvest that mints an
  integer-lb `honey_extracted` lot with capacity/withdrawal/residue gates
  (`src/farmbench/tools/livestock/registry-apiary-harvest.ts#harvestApiaryHoney`), and
  shared honey sale holds (`src/farmbench/engine/food-safety.ts#apiarySaleBlocked`).
  Two High gaps remain: no apiary enterprise margin view, and a caller-driven honey-lot
  revaluation in `manage_bees action=storage` that feeds NAV/scoring.
- **Economic viability: not established.** No fixed-seed apiary-only run exists or was
  executed; generic reference profitability cannot establish this persona.

## Index

| Document | Contents |
|---|---|
| `01-orientation.md` | Stage 1 - discovery and observation surfaces |
| `02-establishment.md` | Stage 2 - establish/place/plan_move |
| `03-colony-management.md` | Stage 3 - feed/water/treat/requeen/split/reposition/upkeep |
| `04-pollination.md` | Stage 4 - offers/accept/inspect/settlement |
| `05-harvest.md` | Stage 5 - extraction vs harvest, grade, storage |
| `06-sale-and-profit.md` | Stage 6 - sale outlets, holds, ledger/NAV, repeatability |
| `findings-and-fixes.md` | Ranked findings with exact fixes and regression scenarios |
| `verification.md` | Fixed setup, verified / not verified, queries, environment |

## Finding counts

Critical 0 - High 2 - Medium 0 - Low 3

## Prior finding IDs re-checked against current source

- HNY-01: **still open (High)** - no apiary enterprise budget or margin observation;
  exhaustive symbol grep over `src/farmbench/engine` finds no `apiaryEnterprise*`,
  and `get_profit_levers` (`src/farmbench/tools/registry/profit-levers.ts`) has no
  apiary lever.
- HNY-02: **resolved** - `manageBeesExtraction` is read-only and returns
  `mintsLot: false` with `enablingTool: 'manage_bees action=harvest'`
  (`src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesExtraction`),
  and harvest rejects any phase other than Evening
  (`src/farmbench/tools/livestock/registry-apiary-harvest.ts#harvestApiaryHoney`).
- HNY-03: **resolved in current source** (the prompt's note is stale) - `manageBeesCore`
  routes both `grade`/`honey_grade` and `standing`/`buyer_standing`
  (`src/farmbench/tools/livestock/registry-livestock-bees.ts#manageBeesCore`).
- HNY-04: **resolved** - `choreCapacityBound` and the per-phase cap are published
  (`APIARY_CHORE_PHASE_CAP`, `src/farmbench/tools/livestock/registry-livestock-bees.ts#withApiaryChoreCount`),
  and `establish` reports `maxColonies` on capacity rejection.
- HNY-05: **resolved** - `settlementKind` is persisted and validated
  (`src/farmbench/engine/state/invariants-livestock.ts#assertApiaryContracts`).

New findings this pass: HNY-06 (High), HNY-07 (Low), HNY-08 (Low), HNY-09 (Low).
