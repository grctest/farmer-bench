# Manure → digester → power → nutrient seam

Static audit of the four-entity seam described in `prompts/plan-prompt/seams-03-manure-digester-power-nutrient.md`, re-derived from current source on 2026-12-29.

## Fixed audit parameters

| Parameter | Value |
|---|---|
| Seed | `1` (deterministic reference seed) |
| Ruleset | `realism_v1` |
| Opening scenario | canonical `createOpeningState` — 40-acre `F-001`, 60 layer head, 10,000,000c cash (`src/farmbench/engine/scenario.ts:195-215,702-760`) |
| Horizon | 365 days (one crop year); a second 365-day year for stage-6 repeatability |

No fixed-seed dispatcher probe was run: the prompt reserves that to explicit operator
authorization. Every claim below is `source-verified`; runtime success is not claimed.

## Overall verdict

**Partially functional** (`source-verified`, not runtime-probed)

- **Technical support:** the four-entity chain is wired through one registry entry per
  action, reaches the engine handlers, persists ledger/inventory/soil truth, and applies
  the shared lien gate to metered export. Three High findings remain open: F1 (retire +
  rebuild lets a digester settle twice in one year and mints a duplicate digestate lot
  id); F2 (digestate credits nitrogen only at a field-size-dependent kg/ha rate); F3
  (the nutrient hand-off bypasses the shared manure setback/winter gates).
- **Economic result:** not measured at runtime. Source-derived arithmetic shows the
  advertised one-season NAV delta is `0` while the full build→settle→apply chain is
  NAV-negative by `digestateValueCents + digestateHandlingCostCents` (3,000c at 100 head),
  and the settlement tool reports gross cash instead of the actual cash movement.

## Evidence classes

| Class | Meaning in this report |
|---|---|
| `source-verified` | Read and traced in the current `src/` and `lat.md/` tree; no execution |
| `historical` | Earlier report statement, used only for finding IDs or probe hints |
| `committed-artifact` | Dated artifact checked in the repo; not proof of current behaviour |
| `runtime-probed` | **Not used** — no probe was executed |

## Stage summary

| Stage | Outcome | Evidence |
|---|---|---|
| 1. Feedstock gate | Fully functional (source), minus the retire+rebuild hole (F1) | [stage-1-feedstock-gate.md](stage-1-feedstock-gate.md) |
| 2. Annual settlement | Partially functional — once per live digester-year, bypassable via retire+rebuild (F1) | [stage-2-annual-settlement.md](stage-2-annual-settlement.md) |
| 3. Digestate as inventory | Fully functional (source) except duplicate-id risk from F1 | [stage-3-digestate-as-inventory.md](stage-3-digestate-as-inventory.md) |
| 4. Nutrient hand-off | Partially functional — shared writer used, but N-only, wrong kg/ha basis, no compliance gates (F2/F3) | [stage-4-nutrient-hand-off.md](stage-4-nutrient-hand-off.md) |
| 5. Power and lien | Fully functional (source) — both export tools gated, dynamic enabling tool; doc drift only (F6) | [stage-5-power-and-lien.md](stage-5-power-and-lien.md) |
| 6. Recovery and year boundary | Partially functional — year rollover works, retire+rebuild does not (F1); hardcoded lien hint, no cash guard (F6/F7) | [stage-6-recovery-and-year-boundary.md](stage-6-recovery-and-year-boundary.md) |

## Report contents

- [verification.md](verification.md) — parameters, anchor/call-path matrices, negative evidence, open/resolved list
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact file/symbol fixes and regressions
- [stage-1-feedstock-gate.md](stage-1-feedstock-gate.md)
- [stage-2-annual-settlement.md](stage-2-annual-settlement.md)
- [stage-3-digestate-as-inventory.md](stage-3-digestate-as-inventory.md)
- [stage-4-nutrient-hand-off.md](stage-4-nutrient-hand-off.md)
- [stage-5-power-and-lien.md](stage-5-power-and-lien.md)
- [stage-6-recovery-and-year-boundary.md](stage-6-recovery-and-year-boundary.md)

## Method

- Read `lat.md/*.md` (excluding `lat.md/tests/**`, `lat.md/.cache/**` and `plans/`),
  `README.md`, and `CHANGELOG.md`, then re-derived reality from current `src/`.
- Started at `TOOL_REGISTRY` / `diversificationToolEntries`, followed the provider-visible
  schema, phase/availability gates, handler, engine mutation, ledger/NAV, observation and
  invariants for every named symbol in section 4 of the prompt.
- Did not modify `src/`, tests, catalogs, configuration or `lat.md/`.
- Prior findings are referenced only by ID (F1–F10) as `historical`; each was
  re-checked against current source.
