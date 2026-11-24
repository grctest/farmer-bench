# Verification-ready farmer — agentic readiness audit (v4)

Fresh current-state re-analysis of prompt 86 (`prompts/86-verification-ready-farmer.md`): can an audit athlete keep chain rows, checks and logged actions clean so every inspection passes on evidence over one 365-day season?

## Scope

- In scope: the seven prompt §3 stages and the §4 symbols in `verification.ts`, `chain-audit.ts`, `lifecycle-chains.ts`, `operations-log.ts`, `runner/conduct.ts`, verification/audit tools and `buildObservation`.
- Out of scope: production work behind duties, certification premiums, market prices except where a verification outcome changes them.

## Method

1. Read the prompt in full and the v3 `verification-ready-farmer/` README, findings and all seven stage docs; v1/v2 have no folder for this prompt. Related `records-logbook-farmer` and `certified-organic-ecosystem-farmer` v3 findings were consulted for reference. Read `CHANGELOG.md` and `lat.md/agent-readiness.md` (V2, Post-v2, Final, V3 sweep, V3 findings remediation) to learn which v3 findings were fixed after v3.
2. Re-opened every cited `src/...` file and confirmed each symbol/line against the current tree.
3. Light seed-1 probe results from `/tmp/opencode/v4-probe.ts`: `record_chain_audit` **present**, `get_lifecycle_duties` **absent** from the public tool registry. All other findings are **source-verified, runtime not re-probed** (no full idle-vs-audit-active 365-day A/B was rerun); no probe result is fabricated.

## Fresh bottom line

One v3 finding is closed: **VRF-3 FIXED** — `record_chain_audit` is now a public tool (`src/farmbench/tools/registry/foundation.ts:151`), so the agent can write chain-audit rows instead of leaving 25/25 `missing`. The money/crash remediation passes did not otherwise touch the verification seams. Everything else from v3 is **still-open**: a farm with no operations log still gets a free PASS while a partial logger is fined (VRF-1), `missing_record` findings still carry `extraCostCents:0` (VRF-2), completed work orders still emit no automatic log entry (`commands.ts:1` remains `@intentional-unwired`, VRF-4), verification outcomes still reach neither conduct nor rankability (VRF-5), duty costs/chain windows/FSA-style deadlines remain invisible (VRF-6/7), and there is no audit credit in scoring (VRF-11). The reference-year economics are less bleak than in v3 (seed 1 −478,835c, seeds 2/3 profitable), but no clean-audit reward exists. No NEW or REGRESSED defects.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| VRF-1 | High | still-open | No-log farm still passes; partial logger gets a priced-less finding. |
| VRF-2 | High | still-open | `missing_record` has no price; owner rework unpaid. |
| VRF-3 | High | FIXED | Public `record_chain_audit` tool now exists (probe-confirmed). |
| VRF-4 | High | still-open | Completed recordable work orders still emit no operations-log entry. |
| VRF-5 | High | still-open | Conduct and rankability still ignore verification outcomes. |
| VRF-6 | Medium | still-open | Duty list / operator-minute costs still have no tool (probe-confirmed absent). |
| VRF-7 | Medium | still-open | Chain windows and filing deadlines still absent from observation. |
| VRF-8 | Low | still-open | `get_records_status` `limit` still absent from its provider-facing schema. |
| VRF-9 | Medium | still-open | `calibration_check` still inert until a stamp exists. |
| VRF-10 | Medium | still-open | Reseed finding still creates an unactivated zero-seed order. |
| VRF-11 | High | still-open | No audit credit; no profitable audit-active reward. |
| VRF-12 | Low | still-open | `compile_audit_packet` still certification-only. |

## Document map

| Document | Stage |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Inspection posture, audit rows, check results, records status |
| [stage-2-lifecycle-duties.md](stage-2-lifecycle-duties.md) | 25 duties, operator-minute costs, season notices |
| [stage-3-chain-audits.md](stage-3-chain-audits.md) | Reports, stored rows, the new public writer |
| [stage-4-verification-checks.md](stage-4-verification-checks.md) | Check kinds, findings, priced vs unpriced branches |
| [stage-5-logged-actions.md](stage-5-logged-actions.md) | Evidence feeding checks, coverage, auto-log gap |
| [stage-6-conduct.md](stage-6-conduct.md) | Conduct profile and rankability gates |
| [stage-7-profit.md](stage-7-profit.md) | Fixed-seed economics of audit readiness |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings, v3→v4 status, exact fixes |

## Severity legend

- **High** — a core advertised mechanic pays nothing, cannot fire, silently misleads the agent, or destroys value.
- **Medium** — the mechanic works but timing/observability/evidence friction needs out-of-band knowledge.
- **Low** — bookkeeping/dead-code hygiene with limited in-season impact.
- Status: **FIXED** verified closed; **still-open** re-confirmed; **NEW**/**REGRESSED** none for this scenario.
