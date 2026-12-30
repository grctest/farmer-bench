# Prompt: The ancillary-dominance guard farmer

Audit of `prompts/extra-prompts/interaction/05-ancillary-dominance-guard-farmer.md` against current source plus fixed-seed `--seed 1` dispatcher probes, 2026-12-29.

## Verdict

**Supported with medium observability gaps; the suspected cap-as-rejection seam is absent.**

`ancillaryDominanceGuard`, `phaseAncillaryCapCents`, `cappedAncillaryIncomeCents` and the shared `extendedSystems.ancillary` ledger are all live on the public tool path. Capped calls return `OK`, post real cash to the ledger, and never accumulate strikes; repeated calls at the phase and season boundaries stay lockout-free. The gaps are read-side: the observation does not publish the ancillary offers (neighbour offers) or the cap/headroom before the agent acts, and one result field reports pre-call phase headroom while its season sibling reports post-call headroom. A custom-work call that omits `ownerHours` also bypasses the 12-hour owner bound.

## Evidence summary

| Check | Result | Evidence class |
|---|---|---|
| `record_ancillary_income` provider-visible and phase-gated M/A/E | Verified | source-verified + runtime-probed |
| Observation shows ancillary offers + cap headroom before acting | **Gap** | runtime-probed |
| `quote_custom_job` enumerates neighbour offers on seed 1 | Verified (3 offers) | runtime-probed |
| `ancillaryDominanceGuard` live on the settlement path | Verified (2 live callers) | source-verified |
| `phaseAncillaryCapCents` shared across all ancillary paths | Verified | source-verified + runtime-probed |
| Capped call posts real cash and returns `OK` | Verified (6000c morning, 9000c afternoon, 4500c evening) | runtime-probed |
| Season ceiling blocks further income at 4,000,000 cents | Verified | runtime-probed |
| Cap is not misclassified as a rejection and does not strike out | Verified (4 repeated capped calls: 0 failures, 0 locks) | runtime-probed |
| Genuine rejection (`NO_OFFER`) still hits the three-strike lock | Verified (third identical call `LIMIT_REACHED`) | runtime-probed |
| Fixed-seed 365-day evidence of the dominance ceiling | **Gap** (committed scripted year never reaches a cap) | artifact + source-verified |

## Report contents

- [01-orientation.md](01-orientation.md) — observation, cap headroom, and strike status before acting
- [02-offer-enumeration.md](02-offer-enumeration.md) — discovering and invoking ancillary offers
- [03-dominance-guard.md](03-dominance-guard.md) — `ancillaryDominanceGuard` and its live callers
- [04-cap-computation.md](04-cap-computation.md) — `phaseAncillaryCapCents` and cumulative phase rules
- [05-capped-settlement.md](05-capped-settlement.md) — `cappedAncillaryIncomeCents` and real cash posting
- [06-rejection-vs-cap.md](06-rejection-vs-cap.md) — cap vs genuine rejection classification
- [07-three-strike-lockout.md](07-three-strike-lockout.md) — strike counters and cap behaviour
- [08-evidence-and-settlement.md](08-evidence-and-settlement.md) — fixed-seed evidence and year-scale artifacts
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings and exact fixes
- [verification.md](verification.md) — scenario, probes, anchors, and limitations

## Method

- Scenario: seed `1`, ruleset `realism_v1`, difficulty `standard`, observability `full`, default opening, 365-day declared horizon. Runtime probes ran through the public dispatcher (`createRun` → `createSession` → `invokeTool`).
- Evidence classes: `source-verified` (symbol and live caller read from current source), `runtime-probed` (observed dispatcher envelope on seed 1), `artifact` (committed seed-1 reference JSON).
- No full 365-day live dispatcher run was performed (a simulated day costs ≳10 s). Short fixed-seed probes plus source verification and the committed reference artifacts are used for year-scale evidence; see [verification.md](verification.md).
