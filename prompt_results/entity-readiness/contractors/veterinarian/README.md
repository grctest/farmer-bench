# FarmBench individual-entity audit — `vet` paid specialist (Veterinarian)

Read-only, source-first audit executed under `plan-prompt/contractors-10-veterinarian.md`.

## Verdicts

- **Overall: Partially functional** — the veterinary consultation and procedure products are wired end to end in current source, but the advertised `COUNTERPARTY.vet` standing loop is dead and parts of the agent-facing readout omit decision-critical fields.
- **Technical support: Partially functional** — identity, schema, availability, lag, budget gates, real procedure mutations, ledger settlement, tick/year persistence and guard paths are source-verified; standing/reputation and two observability seams are not.
- **Economic viability: Not verifiable** — no dispatcher probe was authorized and the published scripted reference never calls a consult or vet procedure, so neither the 25,000¢ fee nor any seed result proves this specialist profitable.

## Persona / analysis frame (source-only; runtime not re-probed)

| Field | Value |
|---|---|
| Seed | 3 (published reference seed; **not** treated as proof of vet profitability) |
| Ruleset | `standard` (leaderboard default; `realism_v1` not required by any vet path) |
| Opening scenario | Standard opening with a livestock herd whose health/disease state declines; agent books one `health` consult, waits the 2-day lag, then chooses between `call_vet`, a care task, or a diagnostic |
| Horizon | 365 days / 4 phases (1,460 ticks) |
| Runtime | **not re-probed** — no dispatcher probe, no `bun test`, no live provider, no full check chain |

## Evidence labels used throughout

- **source-verified** — derived by direct reads of current `src/` (and committed schema JSON). This audit is predominantly source-verified.
- **committed-artifact** — dated repository artifact (`CHANGELOG.md`, `README.md`, `docs/reference/scripted-year-baseline.json`); not proof of today's behavior.
- **historical** — prior audit folders (`agent-readiness-v6/...`) consulted only for ID/probe preservation.
- **runtime-probed** — none in this audit.

## Documents

| Stage | Topic | Verdict |
|---|---|---|
| [stage-1-identity-discovery.md](stage-1-identity-discovery.md) | Identity, service ID, discovery, schema export | Fully functional |
| [stage-2-advice-vs-procedure.md](stage-2-advice-vs-procedure.md) | Advice stream vs real health change | Fully functional |
| [stage-3-lag-windows-escalation.md](stage-3-lag-windows-escalation.md) | Reply lag, best/worst timing, escalation | Partially functional |
| [stage-4-booking-capacity.md](stage-4-booking-capacity.md) | Brief gate, 24/6 caps, reply scheduling | Fully functional |
| [stage-5-pricing-reputation.md](stage-5-pricing-reputation.md) | 25,000¢ fee, 0.90/0.04 model, reputation | Partially functional |
| [stage-6-enabling-gates.md](stage-6-enabling-gates.md) | Topic scope, `VET_SCRIPT_REQUIRED`, procedure gates | Partially functional |
| [stage-7-cancellation-failures.md](stage-7-cancellation-failures.md) | Rejections, recovery, no early reply, no mint | Partially functional |
| [stage-8-interactions.md](stage-8-interactions.md) | Herds, crops, machines, staff interaction | Partially functional |
| [stage-9-settlement-nav.md](stage-9-settlement-nav.md) | Ledger, fees, once-only charge, NAV | Fully functional |
| [stage-10-standing-reputation.md](stage-10-standing-reputation.md) | `COUNTERPARTY.vet` persisted standing | Partially functional |
| [stage-11-observation-next-tool.md](stage-11-observation-next-tool.md) | Observation, notice, next enabling tool | Partially functional |
| [stage-12-preventive-reproductive-economics.md](stage-12-preventive-reproductive-economics.md) | Diagnostics, sync, embryo transfer, euthanasia | Fully functional |
| [stage-13-profit-invariants-repeatability.md](stage-13-profit-invariants-repeatability.md) | Invariants, tick/year durability, profitability | Partially functional |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings with fixes and regressions | — |
| [verification.md](verification.md) | Method, scope guardrails, trace inventory, limits | — |

## Severity summary

| Critical | High | Medium | Low |
|---:|---:|---:|---:|
| 0 | 1 | 4 | 3 |

Top findings: `VET-01` (High, dead vet standing loop), `VET-02`, `VET-03`, `VET-04`, `VET-05` (Medium), `VET-06`–`VET-08` (Low).
