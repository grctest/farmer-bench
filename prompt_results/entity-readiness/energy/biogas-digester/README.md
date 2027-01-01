# Biogas digester — FarmBench individual-entity readiness audit

Audit of the single `digester` (biogas) facility: 2,000,000¢ capital, 1,000,000¢/yr flat revenue, 100-head minimum, `digestate` byproduct. Prompt: `prompts/plan-prompt/energy-03-biogas-digester.md`.

## Implementation status (2026-01-01)

**Fully functional.** All seven findings (F-BG-01 … F-BG-07) are implemented and verified by targeted tests under `tests/unit/biogas-entity-readiness-fixes.test.ts` and `tests/unit/biogas-sales-readiness.test.ts`. `digesterNavDeltaCents()` reconciles with `computeNav`; `applyDigestate` now runs the shared manure winter/setback compliance gates (halving efficacy and recording violations, with only a state-issued variance as exemption); the digester status and observation surface `apply_digestate` as the next enabling tool with a digestate-available alert and report `build_digester` once the 100-head gate is met; the settlement due day is enforced (`NOT_DUE`) at `ENERGY_SETTLEMENT_DAYS`; `apply_digestate` requires `field_id` at the boundary and `settle_biogas_revenue` echoes ignored caller amounts; and retiring a digester writes off any stranded digestate lot. No finding remains open or blocked. See `findings-and-fixes.md` (Implementation status) and `verification.md` for the commands and results.

## Original audit verdict (2026-12-29)

**Partially functional** — source-verified only; the end-to-end loop exists and is reachable, but three source-visible defects remain in the advertised economics, the manure compliance gates and the "next enabling tool" observation. No runtime probe was executed, so runtime success is not claimed.

- **Technical support:** implemented end to end in current source. All four digester-domain tools (`build_digester`, `settle_biogas_revenue`, `apply_digestate`, `retire_enterprise` target `digester`) register once, are provider-visible, validate at the dispatcher, mutate state through real ledger/NAV paths, persist across the tick and year boundary, and assert through `assertDiversifiedState`.
- **Economic result:** at 100 head the flat 1,000,000¢/yr still does not recover the 2,000,000¢ capital inside one 365-day season; a two-year payback is published. The digestate side is a small net cost (production + handling debits exceed the applied nutrient value on the NAV path). **Not re-probed** with a fixed-seed dispatcher run.

## Evidence discipline

- Fixed seed / ruleset / opening / horizon for this audit: **none executed**. All references to the canonical opening are source reads of `src/farmbench/engine/scenario.ts` (standard opening, 60 `layer` head, 10,000,000¢ cash, 365-day horizon, `realism_v1`).
- Evidence classes used: **source-verified** (all stage checks below), **committed-artifact** (only where committed tests are cited for expectation shape), **historical** (prior review notes only where labelled). `runtime-probed`: none.
- No `bun test`, check chain, or model provider was run. No source, tests, catalogs, config or `lat.md/` was modified.

## Stage documents

- [01-identity-and-profile.md](01-identity-and-profile.md) — constants, model, state-derived exposure
- [02-build-and-head-gate.md](02-build-and-head-gate.md) — head gate, capital, duplicate rejection
- [03-flat-revenue-and-settlement.md](03-flat-revenue-and-settlement.md) — once-per-year flat payment and duplicate guard
- [04-digestate-byproduct.md](04-digestate-byproduct.md) — digestate lot, application and sale gate
- [05-nav-and-decommission.md](05-nav-and-decommission.md) — NAV, pooled liability, decommission discharge
- [06-observation-and-alerts.md](06-observation-and-alerts.md) — status tool, observation slice, alerts
- [07-failure-modes-and-recovery.md](07-failure-modes-and-recovery.md) — rejection codes, non-destructive recovery
- [08-profit-invariants-repeatability.md](08-profit-invariants-repeatability.md) — economics, invariants, second year

## Findings

See [findings-and-fixes.md](findings-and-fixes.md). Summary:

| ID | Severity | Title |
|---|---|---|
| F-BG-01 | Medium | `digesterNavDeltaCents()` disagrees with `computeNav` (omits digestate handling cost; build-time NAV drops 1,000,000¢) |
| F-BG-02 | Medium | `applyDigestate` bypasses manure setback and winter-spread gates |
| F-BG-03 | Low | Observation never surfaces `apply_digestate` as the next enabling tool |
| F-BG-04 | Low | `digesterStatus.enablingTool` reports `buy_livestock` even when the 100-head gate is already met |
| F-BG-05 | Low | `settlementDueDay: 365` is hardcoded and no settlement due-date gate exists |
| F-BG-06 | Low | `settle_biogas_revenue` silently ignores caller amount keys; `apply_digestate` has no required `field_id` alternative |
| F-BG-07 | Low | Retiring a digester strands residual `digestate` lots (unsellable, unapplicable) |

## Verification

See [verification.md](verification.md) for the per-stage evidence classes and the list of symbols traced.