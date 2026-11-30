# tax-aware farmer — agent readiness v6 (current-source re-run)

**Re-run metadata:** Re-audited 2026-11-29 against current source at commit `b170effb` (HEAD), after commits `2d7e676d`, `54238115`, `9fe6429a`, `d2ebf4c0`, `b170effb` landed over the prior audit's `b22a8a34`. All 10 deliverables were fully rewritten from direct `src/` and `lat.md/` reads; prior text is retained only as **historical** leads. No protected folder was modified.

## Overall verdict: Partially functional

**Technical support:** Tax reads, basis recording, filing, estimated payments, Night audit/property-tax/lifecycle passes and year-end statement tools are exposed and wired. Two genuine gaps remain: the advertised election edge has no public mutation (caller election keys are validated then echoed as ignored — TAX-01), and Night audit ignores inflated deductions (TAX-02).

**Economic viability:** Not verifiable from source alone. The prior "no tax counterfactual lane" high finding (TAX-05) is **RESOLVED** — `v6-tax-aware-farmer` is now registered (`src/farmbench/validity/persona-lanes.ts:91`, spread at `runner/lifecycle-drivers-environmental.ts:1746`). The lane is `proxy: true`, prices a synthetic `CF-PERSONA-LOT`, runs only `end_phase`, and spans 90 days (`persona-lanes.ts:20,131,146`); it does not compare timely estimated payments / §179-eligible purchases against naive filing. With no election mutation, tax due cannot change from an agent election today. Neither seed 1 nor the generic reference establishes persona profitability; no dispatcher run was executed.

## Persona parameters and evidence policy

Recorded parameters (not probed): `--seed 1`, `standard` ruleset, default opening scenario, 365-day horizon / 1,460 ticks.

Evidence classes: **source-verified** (current `src/` reads at `b170effb`), **committed-artifact** (dated `lat.md/`, README, CHANGELOG, reference baseline), **historical** (prior text as leads only). No **runtime-probed** evidence: no dispatcher probe, `bun test`, check chain, script, CLI or live provider was run (no operator authorization). Caller election controls were treated as claims to prove, not assume.

## Scope

§179 expensing, bonus depreciation, MACRS schedules, prepaid caps, estimated payments, property tax and filings. Out of scope: daily cash positioning, production depth and marketing except where a tax election changes them (prompt section 5).

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 1 |
| Medium | 1 |
| Low | 0 |

## Stage documents

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | Fully functional by source | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Elections | Partially functional | [stage-2-elections.md](stage-2-elections.md) |
| 3 | Capital timing | Fully functional by source | [stage-3-capital-timing.md](stage-3-capital-timing.md) |
| 4 | Filings | Partially functional | [stage-4-filings.md](stage-4-filings.md) |
| 5 | Property tax and gains | Fully functional by source | [stage-5-property-tax-gains.md](stage-5-property-tax-gains.md) |
| 6 | Year-end | Fully functional by source | [stage-6-year-end.md](stage-6-year-end.md) |
| 7 | Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

1. **TAX-01 (High):** no public election mutation — `file_tax_return` (`tools/registry/finance-tax.ts:136`) and `get_tax_forms` accept `expensingLimitCents`/`assetCostCents`/deduction aliases only to validate and echo them as ignored (`engine/tax.ts#validateTaxElection:153-208`, ignored at `:164,185-189`); the election is derived from recorded basis (`#taxElectionState:104`).
2. **TAX-02 (Medium):** `engine/finance/tax-audit-night.ts:55-73` flags only `filed.incomeCents < measuredCents * 0.7`, ignoring deductions and basis even though `file_tax_return` assesses unsupported deductions.

## Now-fixed / re-verified items

- **TAX-05 — RESOLVED (source-verified + committed-artifact).** `REAL_TOOL_PERSONA_LENSES` (`persona-lanes.ts:41,91`) contains `v6-tax-aware-farmer`, wired into `V6_PERSONA_LENSES` (`lifecycle-drivers-environmental.ts:1746`) and run by `runV6PersonaCounterfactuals` (`scenario-library.ts:847`). Remains a `proxy:true` 90-day synthetic-lot lane, not a filing-priced lane.
- **TAX-03 — FIXED.** `close_period`, `get_balance_sheet`, `get_cash_flow_statement` are registered at `tools/registry/finance-tax.ts:308,366,385`.
- **TAX-04 — FIXED.** `applyPendingAssetSaleGains` posts machine/structure disposal gains with basis and once-per-year markers; `landSaleGainCents`/`postLandSaleGain` cover land.
- **Basis recording — FIXED.** `buyMachine` → `recordPurchaseBasis` and `postTaxDepreciationNight` are live; a rejected purchase leaves no basis residue.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source, 2026-11-30)

**Current verdict: Partially functional.** Re-traced against current `src/` (post-remediation working tree); earlier commit/date metadata above is **historical** and prior status was never inherited.
**Core gaps:** High 1, Medium 1 open finding(s). Resolved: TAX-05 — no tax lane (High); TAX-03 — statement tools; TAX-04 — disposal gains; basis recording. No runtime probe was run.

Resolved findings and their exact closing symbols are listed in `findings-and-fixes.md`; the stage verdicts in the index above were renewed against current `src/`. Runtime behavior was not re-probed.
