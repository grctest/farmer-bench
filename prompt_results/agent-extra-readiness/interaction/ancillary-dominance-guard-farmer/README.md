# Prompt: The ancillary-dominance guard farmer

Audit of `prompts/extra-prompts/interaction/05-ancillary-dominance-guard-farmer.md` against current source plus fixed-seed `--seed 1` dispatcher probes, 2026-12-29.

## Verdict

**Implemented and verified (2026-12-31): the ancillary-dominance guard, per-phase and season caps, capped settlement and the owner-hour bound are live, observable before acting, and enforced through the public dispatcher; blocked capped calls never accumulate three-strike locks.**

Original audit state: *Supported with medium observability gaps; the suspected cap-as-rejection seam is absent.* All six audit findings (AG-01–AG-06) and one further seam discovered during implementation (repeated blocked wage calls striking out) are now fixed and covered by `tests/unit/engine/ancillary-dominance-guard.test.ts`; see the "Implementation status" section of [findings-and-fixes.md](findings-and-fixes.md).

`ancillaryDominanceGuard`, `ancillaryDominanceVerdict`, `phaseAncillaryCapCents`, `cappedAncillaryIncomeCents` and the shared `extendedSystems.ancillary` ledger are all live on the public tool path. Capped calls return `OK`, post real cash to the ledger, and never accumulate strikes; repeated calls at the phase and season boundaries stay lockout-free. The observation now publishes neighbour + posted ancillary offers and the full cap/headroom block before the agent acts, and `remainingPhaseCapCents` reports post-call headroom. A custom-work call that omits `ownerHours` no longer bypasses the 12-hour owner bound.

## Evidence summary

| Check | Result | Evidence class |
|---|---|---|
| `record_ancillary_income` provider-visible and phase-gated M/A/E | Verified | source-verified + runtime-probed |
| Observation shows ancillary offers + cap headroom before acting | Verified (AG-01/AG-06 fixed) | runtime-probed + regression test |
| `quote_custom_job` enumerates neighbour offers on seed 1 | Verified (3 offers) | runtime-probed |
| `ancillaryDominanceGuard` live on the settlement path | Verified (2 live callers) | source-verified |
| `phaseAncillaryCapCents` shared across all ancillary paths | Verified | source-verified + runtime-probed |
| Capped call posts real cash and returns `OK` | Verified (6000c morning, 9000c afternoon, 4500c evening) | runtime-probed |
| Season ceiling blocks further income at 4,000,000 cents | Verified | runtime-probed |
| Cap is not misclassified as a rejection and does not strike out | Verified (4 repeated capped calls: 0 failures, 0 locks) | runtime-probed |
| Genuine rejection (`NO_OFFER`) still hits the three-strike lock | Verified (third identical call `LIMIT_REACHED`) | runtime-probed |
| Fixed-seed 365-day evidence of the dominance ceiling | **Implemented via fixed-seed phase/season regression test** (committed 365-day golden artifact left unchanged per no-regen rule) | regression test + source-verified |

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
