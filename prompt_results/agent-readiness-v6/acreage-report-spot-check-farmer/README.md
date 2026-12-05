# 91 — Acreage-report / spot-check farmer: audit index

**Verdict: Partially functional.** Technical support: **partially supported** (corn/soybean path traces end-to-end; winter-wheat, deadlines, readouts diverge). Economic viability: **not verifiable** (runtime not re-probed; source formulas only).

- Prompt: `prompts/scenario-prompts/91-acreage-report-spot-check-farmer.md` (read in full, incl. post-remediation notes).
- Evidence class for every material claim below: **source-verified** unless marked otherwise. Runtime behavior is **not re-probed** (no tests/scripts/providers run, per operator constraint). Seed/ruleset/scenario/horizon: no seed was executed; horizon assessed = 365-day season; single ruleset per `README.md`; opening defaults cited from `src/farmbench/engine/scenario.ts#buildStartingState` where used.
- Docs read first (§1): `README.md`, `CHANGELOG.md`, and the §1 focus set under `lat.md/` (`information-programs.md`, `land-water.md`, `compliance-trade.md`, `crops.md`, `finance.md`, `finance-night.md`, `scoring.md`, `invariants.md`, `tool-domains.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`; `agent-readiness.md`/`remediation-state.md`/`code-quality-improvements.md`/`navigation.md` do not exist as direct files in current `lat.md/` — verified by directory listing). `lat_locate` returned no matches for all queries tried, so direct reads were used.

## Stages (one document per §3 stage, each with evidence matrix + full trace)

| # | Stage | Doc | Gate summary |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Partial — deadlines/readouts contradict |
| 2 | Acreage reports | [02-acreage-reports.md](02-acreage-reports.md) | Partial — filing live, year caller-controlled |
| 3 | Spot checks | [03-spot-checks.md](03-spot-checks.md) | Partial — math sound, wheat/zero-evidence silent |
| 4 | Document closure | [04-document-closure.md](04-document-closure.md) | Partial — marker gates Night, caller can fabricate set |
| 5 | Stacking | [05-stacking.md](05-stacking.md) | Partial — conflicts enforced, election keys yearless |
| 6 | Receivables | [06-receivables.md](06-receivables.md) | Partial — cash-at-payment; haircut quoted, never booked |
| 7 | Profit / repeatability | [07-profit-repeatability.md](07-profit-repeatability.md) | Partial — second year pays w/o re-election; econ unverified |

## Findings

See [findings-and-fixes.md](findings-and-fixes.md) (12 findings, ranked, each with exact file/symbol fix + proposed positive/negative regressions) and [verification.md](verification.md) (methods, symbol/caller checks, limitations).

Top findings: **91-A01 (High, still open per prompt note)** two/three deadline authorities; **91-A02 (High)** winter_wheat normalization split breaks readout and direct filing; **91-A03 (High)** compliance vs FSA acreage markers split-brain (penalty for a correct FSA filer); **91-A04 (High)** Night settlement skips `fsaEligibility` gates that readouts publish.

No source, tests, catalogs, configuration, or `lat.md/` were modified. Writes are confined to this folder.
