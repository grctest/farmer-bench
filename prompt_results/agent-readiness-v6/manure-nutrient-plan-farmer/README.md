# Prompt: The manure and nutrient-plan farmer

Audit of FarmBench agentic readiness for one narrow strategy: a large-herd manure
manager whose edge is compliance plus fertility, over a fix-seed 365-day season.
Re-derived from current source on 2026-12-29 against `prompts/scenario-prompts/52-manure-nutrient-plan-farmer.md`.
No source, test, catalog, config or `lat.md/` file was modified; `prior/` and `probes/` were left untouched.

## Audit record

- Seed: not run (no dispatcher probe was executed in this pass; the recommended probe seed is `--seed 1`).
- Ruleset id: `realism_v1` (`src/farmbench/engine/run-config.ts#resolveRunConfig`).
- Opening scenario: `standard` config — 1 field `F-001` (40 acres, parcel `home_place_40`, features `home_yard/shed/hopper`), 1 herd `H-001` (60 layers), starting cash 10,000,000 cents, `STARTING_FACILITIES_BY_CONFIG.standard` = `facility_swine_finisher_small` (1000 head × 0.4 = 400 AU) + `facility_apiary_yard` (0 AU) (`src/farmbench/engine/scenario.ts`).
- Active domains at opening: `farm`, `livestock`, `machinery`, `storage`, `extendedSystems` (`src/farmbench/engine/active-domains.ts#activeDomains`); `manure` becomes active only after an MMP is filed.
- Horizon: 365 crop-year days (clock `yearIndex = 0`, days 1–365) — the annual MMP anniversary falls outside a single 365-day season.

## Verdict

**Partially functional** — source-only verification. The core manure compliance and
nutrient-return loop is wired end-to-end (registry → dispatcher → engine → Night →
observation → ledger/NAV) and the three post-remediation fixes named in the prompt
(MF-04, MF-06, MF-07) are present in current source, but several advertised gates and
observability paths are broken or misleading.

- Technical support: **partially functional** — the loop is exposed and reaches real
  handlers and Night settlement, but the snow-covered winter ban never fires, the only
  opening field is permanently in house-setback breach, an unfiled initial MMP is never
  penalised, and an overflow mark can escalate into a state-invariant crash after
  facility disposal. Many readouts hide the settlement detail.
- Economic result: **not re-probed** — no seed-1 dispatcher run was executed, so no
  profitability claim is made. Costs, prices and NAV buckets were traced from source
  only; see [stage-7-profit.md](stage-7-profit.md).

## Report contents

- [stage-1-orientation.md](stage-1-orientation.md)
- [stage-2-plan-and-fees.md](stage-2-plan-and-fees.md)
- [stage-3-storage.md](stage-3-storage.md)
- [stage-4-application.md](stage-4-application.md)
- [stage-5-haul-and-compost.md](stage-5-haul-and-compost.md)
- [stage-6-deadlines.md](stage-6-deadlines.md)
- [stage-7-profit.md](stage-7-profit.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Method and evidence classes

- `source-verified` — read from the current tree (`src/`, `lat.md/`); citations name the exact file and symbol.
- `committed-artifact` — an existing checked-in artifact, policy or constant that documents intent, never proof of runtime behaviour.
- `runtime-probed` — a fixed-seed dispatcher invocation. **None in this pass.**
- `historical` — an earlier audit or prompt note. Used only to name prior finding ids; never to establish current status.

Post-remediation notes resolved in current source: **MF-04** (`manureOverflowMarks` episode
guard in `advanceManureStorageNight`), **MF-06** (`manureStorageAnimalUnits` feeding
`manureManagementStatus`), **MF-07** (`applyFinishedCompost` routing through
`applySoilAmendment`). Still open: **MF-01** (status/enforcement grace-window mismatch)
and **MF-03** (generic `daysLate` fallback — now unreachable dead code, reported as F-11).

