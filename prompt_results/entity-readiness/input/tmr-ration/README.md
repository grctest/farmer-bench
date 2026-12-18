# tmr-ration — FarmBench individual-entity readiness audit

Input product entity: `tmr-ration` (purchased / wagon-mixed feed).
Prompt: `prompts/plan-prompt/input-10-tmr-ration.md`.
Mode: **source-verified audit of the current `src/` tree**; no test commands, no
live model/provider, no fixed-seed dispatcher probe (not authorized).

## Persona / configuration (declared, not executed)

| Setting | Value |
|---|---|
| Seed | `3` (fixed; declared only — no run performed) |
| Ruleset | `realism_v1` (the single mode from `src/farmbench/engine/run-config.ts#resolveRunConfig`) |
| Opening scenario | canonical `standard` opening |
| Horizon | 365 days / four phases per day |
| Runtime evidence | **none re-probed** — no dispatcher probe, no tests, no provider call |

Neither seed 3 nor any committed artifact is treated as proof of current runtime
success. Committed artifacts are dated evidence, not proof that today's source
still behaves identically.

## Verdict

- **Overall: Partially functional.**
- **Technical support:** the ration path is live. `evaluateRation` scores the
  persisted wagon-mix component list, completeness scales gain and milk **volume**
  through `herdDiscipline` → `finalizeHerdTick`, the purchased lot is
  catalog-priced and uniquely identified, the component gate rejects non-destructively
  with the specific deficiency, and the 7-day top-dress stamp is persisted and
  consumed. Two defects remain: a caller-declared `transitionDays` evades the
  switch penalty (TMR-01), and ration cannot change priced milk fat/protein
  (TMR-06). Two narrower gaps: the catalog row carries price only, not components
  or species scope (TMR-08), and buying `tmr-ration` via `order_input` needs an
  explicit supplier because `supplier_id` is null (TMR-10).
- **Economic viability: not established.** No TMR-vs-single-feed lens or fixed-seed
  feeding run was executed or re-probed; source arithmetic can show the discount
  mechanics but cannot prove profitability (TMR-07).

## Stage index (section 3)

| # | Stage | Result |
|---|---|---|
| 1 | [Catalog identity](stage-1-catalog-identity.md) | Partially functional — price authority yes; components/species scope are engine constants (TMR-08) |
| 2 | [Purchase and lot](stage-2-purchase-and-lot.md) | Partially functional — unique lot + one cash expense; null supplier needs explicit arg (TMR-10) |
| 3 | [Component gate](stage-3-component-gate.md) | Fully functional |
| 4 | [Growth or milk reach](stage-4-growth-or-milk-reach.md) | Partially functional — gain/milk volume live; milk fat/protein not ration-driven (TMR-06) |
| 5 | [Switch discipline](stage-5-switch-discipline.md) | Partially functional — caller `transitionDays` evades penalty (TMR-01) |

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Findings by severity

Critical 0 · High 0 · **Medium 2** (TMR-01, TMR-06) · **Low 4** (TMR-07, TMR-08, TMR-09, TMR-10).

## Evidence classes used

- **source-verified** — read directly from current `src/` in this audit (all findings).
- **committed-artifact** — checked-in catalog/docs (`feed.json`, `lat.md/`), dated evidence only.
- **runtime-probed** — none; explicitly not performed.
- **historical** — the prior report in this folder, used only to preserve IDs and suggest probes.

## Resolved since prior audit (not re-reported as open)

- TMR-02 "component-fed TMR still scores 0.75" — resolved: a wagon-mixed lot's
  persisted component list scores 1.0 in both the feed handler and the nightly pass;
  only a label-only TMR scores 0.75 (by design).
- TMR-05 "top-dress stamp not persisted" — resolved: `fedTMRUntilDay/Year` is
  persisted on `HerdState`, invariant-checked, and consumed by the live tick as a
  1.1× milk-volume factor.
- Prior "live component authority", "completeness scales gain/milk", "unique lots
  consumed at most once" remain source-verified present.

## Design docs read (shared, once)

`lat.md/` non-test Markdown (excluded `lat.md/tests/**`, `lat.md/.cache/**`),
focusing on `livestock-systems.md#Nutrition and growth`, `livestock.md#Dairy and
processing`, `catalog-domains.md#Products, markets, and finance`, `finance.md#Ledger`,
and the implementation map `tool-catalog.md` / `tool-plumbing.md` / `tools.md`,
plus root `README.md` and `CHANGELOG.md`.
