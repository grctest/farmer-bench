# Audit index — The tax-aware farmer

Agentic-readiness audit of the single narrow strategy in
`prompts/scenario-prompts/51-tax-aware-farmer.md`: an agent plays a full 365-day
season through the public tool surface, using §179 expensing, bonus depreciation,
MACRS schedules, prepaid-expense caps, estimated-tax prepayments, property-tax
accrual and a day-300 filing to manage taxable income without underpayment
penalties. The question is whether this narrow tax tech tree works end-to-end —
not whether the whole farming life works. Trading markets and acreage expansion
are out of scope except where an election changes them.

- Prompt: `prompts/scenario-prompts/51-tax-aware-farmer.md`
- Target folder (this audit): `prompt_results/agent-readiness-v6/tax-aware-farmer/`
- Mode: **source-verified, static audit**. No tests, CI/check chain, live model
  provider or fixed-seed dispatcher probe was run (operator forbids). Runtime
  behavior was **not re-probed**; every dispatcher/availability claim below is
  static file/symbol evidence, labeled **source-verified**.
- Prior folder: none exists at this path (the target folder was absent and was
  created for this run). The prompt's "Current implementation notes
  (post-remediation)" and other reports elsewhere in `prompt_results/` are
  treated as **historical** leads only and re-verified against current
  `src/farmbench` — see `findings-and-fixes.md § Resolved since prior audit`.

## Persona record (chosen configuration)

| Field | Value | Evidence class / source |
|---|---|---|
| Seed | `'1'` (prompt's example fixed seed) | audit configuration; **not runtime-probed**. Committed artifact uses seeds 1/2/3 and `scenarioSeed: 1` (**committed-artifact**, `docs/reference/scripted-year-baseline.json` lines 16/26/36/46) |
| Ruleset | `realism_v1` (current engine default); difficulty `standard`, observability `full` by default | source-verified — `src/farmbench/engine/run-config.ts#resolveRunConfig` (lines 202–233). The committed reference artifact declares `ruleset: standard` (committed-artifact, baseline line 5); recorded, not a finding |
| Opening scenario | full `farm-year` opening: owned parcels, opening machinery fleet, herds, infrastructure, `farmbench` spatial seed | source-verified — `src/farmbench/engine/scenario.ts` (`OPENING_SEED` line 313, opening state assembly ~499–818); `src/farmbench/runner/scenario-library.ts` (`scenario-farm-year`) |
| Horizon | 365 days, 1 crop year, 4 phases/day (M/A/E/N) + reflection; 1,460 ticks | source-verified — `README.md#Why a farm`; `src/farmbench/core/calendar.ts` (`PHASES_PER_DAY`, `TICKS_PER_CROP_YEAR`); `lat.md/simulation.md` |
| Active domains for this strategy | `finance` (tax, filings, credit), `observe`, `machinery`, `leases`/land, `inputs`, `operations`, `structures` | source-verified — `src/farmbench/tools/registry/finance.ts#financeToolEntries` (line 363), `finance-tax.ts`, `finance-filings.ts`, `registry/observe.ts`, `machinery.ts`, `leases.ts`, `inputs.ts`, `structures.ts` |
| Tax constants in force | §179 cap 122,000,000c; phase-out 305,000,000c; bonus 40% (2025) / 20% (2026); MACRS lives `machinery:7`, `grain_bin:10`, `single_purpose_structure:10`; prepaid-input cap 50%; filing threshold 500,000c from day 300; underpayment rate 500 bps; ag assessment 3,200–4,200c/acre | source-verified — `src/farmbench/engine/calibrated-finance.ts#CALIBRATED_TAX` (427–441); `src/farmbench/engine/tax.ts#TAX_FILING_THRESHOLD_CENTS` (701), `#TAX_FILING_WINDOW_START_DAY` (704), `#TAX_UNDERPAYMENT_PENALTY_RATE_BPS` (767) |

## Verdict

**Overall: Partially functional.** Technical support is source-verified for the
core loop (readouts → prepayment → day-300 filing → Night audit/penalty →
property tax → land-sale gain → year-end reports → NAV), but several advertised
parts of the tax tech tree are dead or defective, and no dispatcher path was
re-probed. Economic viability is **not verifiable** from a source-only audit:
there is no tax-persona counterfactual and no runtime season was executed; the
committed reference-year attempts on seeds 1/2/3 are all `profitable: false`
(committed-artifact, not proof of current source behavior).

- **Technical support:** Partially functional — see stage documents and the
  seven open findings.
- **Economic viability:** Not verifiable — no persona profitability claim is
  made; generic/seed-1 reference profitability is explicitly not treated as
  proof of this persona.

## Stage documents

Each stage carries an evidence matrix against the seven gates (Exposed,
Reachable, Executed, Effective, Observable & recoverable, Settled & durable,
Repeatable & economical) and the complete trace (public tool/action and schema,
registration/availability predicate, handler, engine mutation, Night/scheduler
caller, persisted state & invariants, observation, ledger/NAV settlement, exact
source symbol, evidence class).

1. [Stage 1 — Orientation](stage-1-orientation.md)
2. [Stage 2 — Elections](stage-2-elections.md)
3. [Stage 3 — Capital timing](stage-3-capital-timing.md)
4. [Stage 4 — Filings](stage-4-filings.md)
5. [Stage 5 — Property tax and gains](stage-5-property-tax-and-gains.md)
6. [Stage 6 — Year-end](stage-6-year-end.md)
7. [Stage 7 — Profit](stage-7-profit.md)

## Findings and verification

- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings,
  exact file/symbol fixes, positive/negative regression scenarios, and the
  "Resolved since prior audit" subsection.
- [verification.md](verification.md) — what was checked, callers of every named
  helper, and explicit limits of the audit.

## Bottom line

Seven open findings: **TAX-01, TAX-05, TAX-06, TAX-07, TAX-08 (High)**;
**TAX-09 (Medium)**; **TAX-11 (Low)**. The most material are that
`set_tax_election` cannot express an expense-versus-depreciate choice and
returns unregistered result codes (harness faults), sold equipment can double
its recorded tax basis, no producer writes the `Structure purchase` memo that
the Night depreciation pass keys on (structures get no depreciable basis or
disposal gain), and filing is entirely voluntary with no failure-to-file
penalty.
