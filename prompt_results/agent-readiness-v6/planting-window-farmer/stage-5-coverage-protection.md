# Stage 5 — Coverage protection

Audit frame: seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` · opening scenario default (not probed) · horizon 365 days. Labels: source-verified / committed-artifact / historical; runtime not re-probed.

## Trace and evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | All named tools resolve to exactly one registry entry with matching actions/aliases. | src/farmbench/tools/registry.ts#TOOL_REGISTRY | source-verified | Pass |
| Reachable | Phase locks, domain prerequisites, capacity and inventory/cash gates let a correct agent arrive without hidden state. | src/farmbench/tools/registry.ts#availableToolsForState | source-verified | Pass |
| Executed | Dispatcher validation/normalization routes to the real handler; work orders bind resources or queue with an activation path. | src/farmbench/runner/dispatcher.ts#invokeTool | source-verified | Pass |
| Effective | `enroll_insurance`, `file_acreage_report`, `claim_prevented_planting` settle indemnities at Night; final-planting void now enforced (V28-01 fixed); owner citations stale (V28-03). | src/farmbench/engine/insurance-engine.ts#settleDuePreventedPlanting / #coverageVoidForFilings; src/farmbench/tools/registry/finance.ts#financeToolEntries | source-verified | Partial |
| Observable / recoverable | Observations, status reads, deadlines and enabling tools disclose prerequisites; rejections are specific and non-destructive. | src/farmbench/engine/observe.ts#buildObservation | source-verified | Pass |
| Settled / durable | Cash/inventory post once; invariants validate state at commit and across the next tick. | src/farmbench/engine/state/invariants.ts#assertStateInvariants | source-verified | Pass |
| Repeatable / economical | Second cycle structurally available; persona economics not verifiable (committed-artifact). | README.md / docs/reference/scripted-year-baseline.json | committed-artifact | Not verifiable |

## Complete trace

- **Public tool/action + schema** — `enroll_insurance` (M/A/E), `file_acreage_report` (M/A/E, actually in finance.ts), `claim_prevented_planting` (M/A/E), `get_insurance_status` (*).
- **Registration and availability predicate** — Insurance registry with policy, event and filed-acreage prerequisites.
- **Handler** — Handlers file policy/acreage and schedule prevented-planting claims.
- **Engine mutation / Night caller** — `settleDuePreventedPlanting` runs in `lending-night.ts`; `insuranceSettlementNight` runs.
- **Persisted state and invariants** — One-time indemnity validated at commit.
- **Observation/alert** — Rejection codes name enabling tools; deadlines published.
- **Ledger/NAV settlement** — Indemnity ledger/NAV posted once.
- **Exact source symbol / evidence class** — engine/insurance-engine.ts#settleDuePreventedPlanting, engine/finance/lending-night.ts, engine/finance/insurance-night.ts, engine/programs.ts#filedAcreageFor — source-verified

## Stage verdict

Partially functional only on stale citations (V28-03, Low); coverage penalty is now enforced.

## Findings touching this stage

- **V28-03 (Low):** stale registry-owner citations for coverage tools.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/phenology.ts#stageForStandGdd`, `src/farmbench/engine/phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS`, `src/farmbench/engine/phenology.ts#solarGddModifier`, `src/farmbench/engine/programs.ts#fsaElectionDayFor`. Historical stage analysis above is retained; no runtime probe was run.
