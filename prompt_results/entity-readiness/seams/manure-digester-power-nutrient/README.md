# Manure → digester → power → nutrient seam

Static audit of the four-entity seam described in `prompts/plan-prompt/seams-03-manure-digester-power-nutrient.md`, re-derived from current source on 2026-12-29.

## Fixed audit parameters

| Parameter | Value |
|---|---|
| Seed | `1` (deterministic reference seed) |
| Ruleset | `realism_v1` |
| Opening scenario | canonical `createOpeningState` — 40-acre `F-001`, 60 layer head, 10,000,000c cash (`src/farmbench/engine/scenario.ts:195-215,702-760`) |
| Horizon | 365 days (one crop year); a second 365-day year for stage-6 repeatability |

No fixed-seed dispatcher probe was run during the original audit: the prompt reserves
that to explicit operator authorization. The audit claims were `source-verified`.
The implementation pass below re-verified the fixed behaviour with targeted dispatcher
regression tests (seed `seam-manure-digester-power-nutrient`).

## Overall verdict

**Fully functional** (source-verified + targeted runtime regressions)

- **Technical support:** the four-entity chain is wired through one registry entry per
  action, reaches the engine handlers, persists ledger/inventory/soil truth, and applies
  the shared lien gate to metered export. All audit findings F1–F10 are now enforced:
  the retire+rebuild double-settlement hole is closed at the farm-year level (F1); the
  digestate hand-off credits N/P/K at a per-hectare rate derived from applied mass (F2)
  and runs the shared manure setback/winter gates (F3); settlement publishes
  `netCashCents`/`digestateCashCostCents` against the real cash move (F4); the enabling
  tool, digestate observation slice and alert name `apply_digestate` (F5); retirement
  names the shared guard's lien enabling tool (F6); settlement refuses with
  `INSUFFICIENT_FUNDS` when cash cannot cover the coproduct cost (F7); the build-time and
  one-season NAV deltas are published separately (F8); required-arg validation and
  ignored-arg echoes are registered (F9); and the due-day gate and herd-gated
  opportunity predicate agree (F10). See the "Post-remediation verification" section
  below.
- **Economic result:** the published build-time NAV delta is the real
  resale-less-capital-less-decommission move (−1,000,000c), and the separate published
  one-season delta equals the measured build→settle→apply NAV movement; the settlement
  tool reports `netCashCents` equal to the actual cash change.

## Post-remediation verification

The fixes were re-verified at runtime with
`tests/unit/entity-readiness/seams-manure-digester-power-nutrient.test.ts` (7 tests,
all passing) plus the pre-existing focused suites
(`biogas-entity-readiness-fixes`, `biogas-sales-readiness`, `energy-settlement`,
`final-finance-energy`). See [verification.md](verification.md) for exact commands and
results, and [findings-and-fixes.md](findings-and-fixes.md) for the per-finding
implementation status.

## Evidence classes

| Class | Meaning in this report |
|---|---|
| `source-verified` | Read and traced in the current `src/` and `lat.md/` tree; no execution |
| `historical` | Earlier report statement, used only for finding IDs or probe hints |
| `committed-artifact` | Dated artifact checked in the repo; not proof of current behaviour |
| `runtime-probed` | Targeted dispatcher regression tests run during the implementation pass |

## Stage summary

| Stage | Outcome | Evidence |
|---|---|---|
| 1. Feedstock gate | Fully functional — herd gate, single install, sequence ids (F1) | [stage-1-feedstock-gate.md](stage-1-feedstock-gate.md) |
| 2. Annual settlement | Fully functional — one contract settlement per farm crop year even across retire+rebuild (F1) | [stage-2-annual-settlement.md](stage-2-annual-settlement.md) |
| 3. Digestate as inventory | Fully functional — unique lot ids, id-uniqueness invariant enforced | [stage-3-digestate-as-inventory.md](stage-3-digestate-as-inventory.md) |
| 4. Nutrient hand-off | Fully functional — N/P/K at the published per-hectare rate, shared compliance gates (F2/F3) | [stage-4-nutrient-hand-off.md](stage-4-nutrient-hand-off.md) |
| 5. Power and lien | Fully functional — both export tools gated, dynamic enabling tool (F6) | [stage-5-power-and-lien.md](stage-5-power-and-lien.md) |
| 6. Recovery and year boundary | Fully functional — safe failures, cash guard, one settlement per crop year (F1/F7) | [stage-6-recovery-and-year-boundary.md](stage-6-recovery-and-year-boundary.md) |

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
