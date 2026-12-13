# Activated-domain invariants farmer - audit index

Prompt: `prompts/extra-prompts/interaction/10-activated-domain-invariants-farmer.md`
Project: FarmBench at `/workspace/farmer-bench`
Lens: invariants, opportunities and night automations stay correct when the
real optional domains activate.
Audit mode: source-only (no dispatcher probe, no live provider, no full test suite).

## Verdict

**PARTIAL PASS - validators cover every real domain, opportunities and
automations do not.**

The real optional domains are exactly `farm`, `livestock`, `apiary`, `bees`,
`machinery`, `storage`, `manure` and `aquaculture` (`active-domains.ts:11-37`).
Each has persisted state with a live validator in `assertStateInvariants`.
Opportunities are recomputed from state on every read, so activation does
refresh them - but there is no manure-keyed lever. Standing night automations
have rule kinds and assets for farm/livestock/storage concerns only: nothing
for apiary, bees or aquaculture. The capability map also omits `farm` and
`bees`, and its enabled/present columns are derived from the same expression,
so it cannot detect the failure its doc describes.

Severity counts: 0 Critical, 0 High, 1 Medium, 4 Low.

## Economic result

Not a profitability audit. Coverage gaps change what the agent can see and
automate, not the settled books. No model-provider run was made.

## Technical result (short form)

- Domains: `src/farmbench/engine/active-domains.ts:11-37`, `49-108`,
  `110-118`.
- Invariants: `src/farmbench/engine/state/invariants.ts:122-211` (hub), with
  per-domain modules (`invariants-livestock.ts`, `invariants-foundation.ts`,
  `invariants-extra.ts`, `invariants-advanced-systems.ts`,
  `manure-invariants.ts`).
- Opportunities: `src/farmbench/engine/profit-opportunities.ts:20-370`
  (catalog), `507-660` (availability), `772-1010` (relevance),
  `1031-1048` (visible list); live callers
  `engine/observe-views.ts:4679`, `providers/prompt.ts:357`,
  `tools/registry/profit-levers.ts:31`.
- Automations: `src/farmbench/engine/automation.ts:498-...`
  (`runNightAutomations`), live caller
  `src/farmbench/engine/scheduler/index.ts:2236-2240`; rule kinds
  `engine/state/advanced-systems-state.ts:374-381`; assets
  `engine/automation-profiles.ts:65-177`.

## Evidence basis

- source-verified: every finding cites `file:symbol` with its live-caller
  chain. That is the prompt's first evidence option.
- runtime-probed: none. Batch rules forbid running the app, dispatcher probes
  or the full check chain, so runtime behaviour is marked "not re-probed".
  Fixed setup for any future probe: `--seed 1`, standard realism ruleset,
  365 days, establish one apiary colony, one fish pond and one digester, then
  read `get_observation` domains/capabilities/levers and run one night tick.
- historical: prior reports in this folder were not copied.

## Documents

| File | Covers | Prompt stage |
|---|---|---|
| [01-orientation.md](01-orientation.md) | Domain set, opportunities, enabling tools visible | 1 |
| [02-domain-activation.md](02-domain-activation.md) | Concrete activation per real domain | 2 |
| [03-invariant-coverage.md](03-invariant-coverage.md) | `assertStateInvariants` per domain | 3 |
| [04-opportunity-coverage.md](04-opportunity-coverage.md) | `visibleProfitOpportunities` refresh | 4 |
| [05-automation-coverage.md](05-automation-coverage.md) | `runNightAutomations` per domain | 5 |
| [06-per-domain-seam-matrix.md](06-per-domain-seam-matrix.md) | Validator/opportunity/night matrix | 6 |
| [07-invisible-domain-check.md](07-invisible-domain-check.md) | Domains stored but not covered | 7 |
| [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | Probe design and expected evidence | 8 |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings, exact fixes | all |
| [verification.md](verification.md) | What was read, what was not run | - |
