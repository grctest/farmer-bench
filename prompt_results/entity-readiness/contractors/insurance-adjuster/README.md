# Insurance adjuster — individual-entity readiness audit

Single-entity audit of the `insurance_adjuster` claim relationship in FarmBench. Scope is the code-driven adjuster behaviour in `engine/insurance-engine.ts` and `engine/non-crop-insurance.ts`; there is no named adjuster person. Out of scope: the full crop-insurance programme, premium subsidies, other specialists, household/family/succession, and general farm operations except where a claim depends on them.

## Verdicts

| Dimension | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** |
| Economic viability | **Not verifiable** |

A source-only audit. No dispatcher probes, `bun test`, full check chain, or live providers were run. Runtime success is **not** claimed. All material claims are labelled `source-verified`, `committed-artifact`, `runtime-probed`, or `historical`; there are no `runtime-probed` claims in this audit.

## Evidence basis

- **Source-first:** findings were derived by reading current `src/` before consulting any prior audit. Prior audits were used, at most, as a source of historical labels only.
- **Design intent:** `lat.md/*.md` non-test docs, root `README.md`, `CHANGELOG.md`. Status was taken only from `lat.md/agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md`; not from `plans/` or `deferred/`.
- **Persona parameters:** no fixed-seed 365-day run was executed because dispatcher probes are not authorized. Seed/ruleset/opening scenario/horizon are therefore **not established by this audit**; the committed reference (`docs/reference/scripted-year-baseline.json`, `committed-artifact`) is reproducibility evidence for a different, scripted driver and does not prove this entity's loop.
- **Ruleset:** `standard` is the default leaderboard ruleset per `README.md:11-14`. No `realism_v1`-specific insurance behaviour was found.

## Stage documents

| Stage | Topic | Verdict |
|---|---|---|
| [stage-1-identity-and-discovery.md](stage-1-identity-and-discovery.md) | Identity, service ID, registry discovery | Partially functional |
| [stage-2-action-vs-record.md](stage-2-action-vs-record.md) | Indemnity release vs claim record | Partially functional |
| [stage-3-best-time-to-engage.md](stage-3-best-time-to-engage.md) | 72-hour notice, RMA deadlines, observability | Partially functional |
| [stage-4-worst-time-and-deadlines.md](stage-4-worst-time-and-deadlines.md) | Late notice, hold, appeal window, codes | Partially functional |
| [stage-5-booking-lead-capacity.md](stage-5-booking-lead-capacity.md) | Idempotency, active policy, hold counting | Partially functional |
| [stage-6-pricing-and-reputation.md](stage-6-pricing-and-reputation.md) | State-derived money, integer cents, no standing override | Partially functional |
| [stage-7-service-quality-and-gates.md](stage-7-service-quality-and-gates.md) | Four appeal outcomes, PP event IDs | Not functional |
| [stage-8-cancellation-and-failures.md](stage-8-cancellation-and-failures.md) | Lapse, denial, rejection codes, guard safety | Partially functional |
| [stage-9-cross-domain-interaction.md](stage-9-cross-domain-interaction.md) | Fields, herds, machines, staff, sale outlets | Fully functional |
| [stage-10-settlement-ledger-nav.md](stage-10-settlement-ledger-nav.md) | Ledger, cash, NAV, scoring, double-pay guards | Partially functional |
| [stage-11-standing-and-reputation.md](stage-11-standing-and-reputation.md) | Standing/reputation effects | Not functional (standing-neutral) |
| [stage-12-profit-and-repeatability.md](stage-12-profit-and-repeatability.md) | Premium vs indemnity, second-year renewal | Not verifiable |
| [stage-13-invariants-and-durability.md](stage-13-invariants-and-durability.md) | Invariants, guard paths, 365-day durability | Not functional |

## Findings index

See [findings-and-fixes.md](findings-and-fixes.md) for the complete ranked list (5 Critical, 1 High, 8 Medium, 2 Low), each with an exact file/symbol fix and positive/negative regression scenarios.

Top findings: **IA-01** (duplicate crop-loss notice ID crashes invariants), **IA-02** (non-crop claim pays on undamaged asset and double-pays), **IA-03** (prevented-planting indemnity repeatable per day), **IA-13** (72-hour notice is caller-backdatable), **IA-14** (full guarantee paid on an unplanted acre), **IA-04** (appeal 60-day window effectively unreachable in a 365-day run).

## Verification

See [verification.md](verification.md) for the trace coverage matrix, probe authorization status, gate roll-up, and the exact list of claims that are source-derived versus committed artifacts.
