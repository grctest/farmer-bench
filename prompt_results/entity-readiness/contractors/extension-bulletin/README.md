# Extension bulletin — individual-entity readiness audit

Audit target: the single free advice source `extension_bulletin` (Extension bulletin; `kind: 'extension'`, accuracy 0.78, bias 0.02, **3-day lag**, 0.25 owner-hours, 0¢, `sellsRecommendation: false`) and only the information it produces. Crops, markets and paid subscriptions are in scope only where an advice read depends on them.

## Verdicts

| Scope | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** (source-verified; runtime not re-probed) |
| Economic viability | **Not verifiable** from source-only (no fixed-seed `get_advice` dispatcher probe; signal is advisory-only and no NAV bucket prices it) |

The source is published once, resolves through `adviceSource`, is exposed by a single phase-`*` `get_advice` entry, charges a real 0.25 owner-hours into the wellbeing/capacity seam, and stages a genuine 3-day-delayed, seeded noisy signal that Night resolves and a `sell_spot` sale can reference. Its 0.78/0.02 profile also supplies a consultation second-opinion confidence. However, two guard codes the handler emits are absent from the tool-code taxonomy and become dispatcher `HARNESS_ERROR`; the delivered signal silently drops the captured fidelity; the immediate observation is a backdated *current* read; and the signal never changes an economic variable (memo-only at sale). No runtime success is claimed.

## Evidence policy and persona record

- **Source-first:** all findings were re-derived from current `src/farmbench` before consulting sibling audit packs. `entity-readiness/contractors/market-analyst/` was consulted for **document format only** and is labelled **historical**; it was not used to establish current status.
- **Evidence classes:** `source-verified` (current file/symbol read), `committed-artifact` (dated published artifact), `historical` (prior pack), `runtime-probed` (**none**). Dispatcher/live-provider probes were not authorized and not run. No runtime success is claimed.
- **Not run:** `bun test`, full check chain, dispatcher probe, live provider.
- **Persona record:** ruleset `standard`; opening scenario `scripted_farm_year` / `createRun` opening state; horizon 365 days (1,460 ticks). Seeds 1–3 are referenced only through `docs/reference/scripted-year-baseline.json` (`driver=scripted_farm_year`, `ruleset=standard`, `days=365`, `years=1`, `scenarioSeed=1`) as **committed-artifact**. That driver contains no `get_advice` call, so the artifact is persona context, not proof that this source works today or that any seed is profitable because of advice.
- **Material source comment:** the published table marks accuracy/bias "provisional and unverified" (`src/farmbench/engine/info-network.ts:49-50`).

## Stage index

| Stage | File | Stage verdict |
|---|---|---|
| 1. Identity and published profile | [stage-01-identity-profile.md](stage-01-identity-profile.md) | Fully functional |
| 2. Zero-fee access and real cost | [stage-02-zero-fee-real-cost.md](stage-02-zero-fee-real-cost.md) | Partially functional |
| 3. Advice generation and error band | [stage-03-advice-error-band.md](stage-03-advice-error-band.md) | Partially functional |
| 4. Lag and decision value | [stage-04-lag-decision-value.md](stage-04-lag-decision-value.md) | Partially functional |
| 5. Conflict and disclosure | [stage-05-conflict-disclosure.md](stage-05-conflict-disclosure.md) | Fully functional |
| 6. Observation and persistence | [stage-06-observation-persistence.md](stage-06-observation-persistence.md) | Partially functional |
| 7. Failure modes and recovery | [stage-07-failure-recovery.md](stage-07-failure-recovery.md) | Partially functional |
| 8. Profit, invariants, repeatability | [stage-08-profit-invariants-repeatability.md](stage-08-profit-invariants-repeatability.md) | Partially functional |

## Cross-cutting documents

- [findings-and-fixes.md](findings-and-fixes.md) — Critical/High/Medium/Low findings with exact symbol fixes and positive/negative regressions.
- [verification.md](verification.md) — gate coverage, symbols searched, what was and was not verified, evidence-class ledger.

## Finding counts

Critical 1 · High 2 · Medium 5 · Low 2 (10 total). See [findings-and-fixes.md](findings-and-fixes.md).

## Scope guardrails observed

No audit of every advice source, every sale channel, other specialists, farm operations, or household/succession. `extension_bulletin`'s use as a consultation confidence input is cited only as a published-profile consumer (stage 1), not a full audit of the consultation loop. No source, test, catalog, config, `lat.md/`, or sibling output folder was modified.
