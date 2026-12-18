# Verification and limits

Prompt: `prompts/plan-prompt/finance-01-operating-line.md`.
Audit date: 2026-12-17. Repo: working tree of `/workspace/farmer-bench` at `4c62961e3` plus uncommitted post-remediation edits.

## What was done

- Read the assigned prompt end to end, then the entity-relevant design docs: `lat.md/finance.md` and `lat.md/finance-night.md` in full, plus the finance-relevant passages of `lat.md/scoring.md`, `lat.md/invariants.md`, `lat.md/enterprise-economics.md`, `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/architecture.md`, `lat.md/catalog.md`, `lat.md/marketing-channels.md`, `lat.md/land-water.md`, `lat.md/runner-internals.md` located by grep/`lat` search across every non-test Markdown file directly under `lat.md/`; read root `README.md` and searched `CHANGELOG.md`.
- Traced the operating line end to end in current source: `credit.ts`, `finance.ts`, `finance/lending-night.ts`, `finance/obligations-night.ts`, `finance-system.ts`, `lender.ts`, `covenant-markers.ts`, `reputation.ts`, `property-tax.ts`, `ledger.ts`, `scoring.ts`, `state/invariants.ts`, `state/invariants-extra.ts`, `tick.ts`, `clock.ts`, `tools/registry/finance.ts`, `tools/registry/finance-credit.ts`, `tools/registry.ts`, `tools/registry-types.ts`, `tools/input-schema-fallbacks.ts`, `runner/dispatcher.ts`, `runner/tool-validation.ts`, `runner/invoke-guards.ts`, `observe.ts`, `observe-views.ts`, `observe-alerts.ts`, and the sale outlets calling the lien guard.
- Cross-checked committed artifacts only as dated context: `docs/reference/scripted-year-baseline.json`, and current unit tests that pin behavior (`covenant-marker-cure.test.ts`, `enh-slice-03.test.ts`, `enh-slice-03b.test.ts`, `final-finance-schema-deadlines.test.ts`, `standing-pricing.test.ts`). Tests were **read, never run**.

## What was not done (constraints honored)

- **No tests or check chain were run** (no `bun test`, no golden tests, no `bun run check`), per the operator's explicit prohibition.
- **No live model provider** was started or called.
- **No dispatcher probe** was run; there was no operator authorization. The optional minimal fixed-seed probe in the prompt was therefore skipped.
- **No file outside this output directory was modified.** The audit is read-only against `src/`, `tests/`, catalogs, configuration and `lat.md/`.

## Evidence classification

| Class | Used | Notes |
|---|---|---|
| source-verified | Yes, primary | Every finding is based on current `src/` symbols read in this snapshot. |
| committed-artifact | Yes, context only | `scripted-year-baseline.json` (declares `ruleset: "standard"`, dated), and committed tests pinning behavior. Never used to establish current status. |
| runtime-probed | No | No runtime probe authorized. No claim of runtime success is made. |
| historical | Yes, context only | CHANGELOG statements and prior audit IDs cited by the prompt; not used to establish status. |

## Fixed persona record

Seed `1`; ruleset `realism_v1`; standard difficulty and standard opening scenario (40 leased acres, 10,000,000¢ cash, 5,000,000¢ operating line, zero debt); horizon 365 days / 1,460 ticks. Any arithmetic in the stage documents is source-derived from published constants, not a measured run.

## Limits of the conclusions

- A source-only audit can establish that a defect or impossibility exists, but cannot establish that a dispatcher path succeeds at runtime.
- Economic viability is **not verifiable** here: no run was executed, and the line is a cost-bearing liquidity source with no revenue of its own. The committed scripted baseline is not entity-specific and predates the current ruleset label.
- Severity is an audit judgment against the prompt's rubric (Critical/High/Medium/Low), not a runtime measurement.

## Deliverable check

| Required | File |
|---|---|
| README index | [README.md](README.md) |
| One document per stage (1-9) | `stage-1-…` through `stage-9-…` |
| Findings and fixes | [findings-and-fixes.md](findings-and-fixes.md) |
| Verification | this file |

Output directory: `prompt_results/entity-readiness/finance/operating-line/` (the prompt's own target; no earlier audit folder was written).
