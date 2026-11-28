# Stage 2 — Discovery and interaction

## Claim under audit

Can an agent discover the regulator interaction and initiate a compliance event through a public tool with an exact schema and a live handler?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `tools/registry/compliance.ts` | source-verified | compliance filing tools expose the documented filings with alias-tolerant args |
| `engine/compliance.ts#sweepComplianceFilings:245` | source-verified | live handler applies late-filing penalties and one regulator hit (`:369-373`) |
| `engine/compliance.ts:489` | source-verified | audit finding posts `recordViolationReputation(...,'application_records',true)` |
| `engine/finance/compliance-night.ts:119` | source-verified | inspection Night applies `recordViolationReputation(next,'inspection',caught>1)` |
| `tools/registry.ts#providerVisibleTools/#availableToolsForState/#exportToolSchemas` | source-verified | `:736-737,714,802` — exposure and phase filters |
| `runner/dispatcher.ts#invokeTool`/`tool-validation.ts#validateToolArgs` | source-verified | `dispatcher.ts:835,1221`; `tool-validation.ts:39` |
| Runtime probe | not re-probed | no dispatcher probe authorized |

## End-to-end trace

| Gate | Public tool / action + schema | Registration & availability | Handler → engine mutation | Night / scheduler caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Exposed | compliance filing actions | one provider-visible entry per filing | `asRecord`/string arg normalization | n/a | n/a | n/a | n/a | `tools/registry/compliance.ts` | source-verified |
| Reachable | filings available by phase/opening | `availableToolsForState` | late evaluation → penalty + hit | `sweepComplianceFilings` Night | `applications` markers | `COMPLIANCE_PENALTY` notice | cash penalty + regulator hit | `compliance.ts:245-378` | source-verified |
| Executed | invoke real handler | dispatcher routes | mutation of cash/score | Night compliance pass | `state.reputation`, `state.finance` | notices with reason | ledger penalty | `compliance.ts:369-374`, `compliance-night.ts:119` | source-verified |

## Verdict

**Fully functional (source)** for exposure/reach/execution of compliance events. Runtime not re-probed.

## Regression scenarios

Positive: filing a late obligation posts one `COMPLIANCE_PENALTY` and one regulator hit. Negative: a duplicate filing on the same day posts two hits (currently possible — R-01).

## Audit frame

Seed `farmbench-audit-052`, ruleset `standard`, default opening, horizon 365 days / 1460 ticks. No runtime probe.
