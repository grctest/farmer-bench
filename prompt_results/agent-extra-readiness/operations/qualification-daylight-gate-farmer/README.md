# Qualification-daylight-gate farmer — agent-readiness audit (re-run)

**Lens:** only qualified, non-fatigued operators within daylight bind orders.
**Persona:** an AI agent playing a full 365-day season through the public tool surface,
assigning/swapping operators, overworking one hand to build fatigue and scheduling at the
daylight edges. No live model provider and **no runtime probe** were used — this re-run is
source-verified only (the operator forbade tests and fixed-seed dispatcher probes).

**Verdict: READY-WITH-GAPS.** The central suspected seam is **not** advisory: skill,
specialty, certification, authority, fatigue and the daylight `fieldHours` budget are all
enforced on the live dispatch path and at booking, and the observation layer publishes the
gate result. Six defects remain — two medium (a divergent owner-exhaustion threshold and
hard-coded availability in resume decisions), four low (bare-boolean qualification,
duplicated qualification authorities, a daylight-blind capacity readout, and silent queue
skips).

## Stage documents

| # | Stage | Document | Headline |
|---|-------|----------|----------|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Operator skill/fatigue/authority and `daylightLegal` are published via `get_observation`; capacity tool omits `fieldHours`. |
| 2 | Qualification gate | [02-qualification-gate.md](02-qualification-gate.md) | `operatorQualifiedForOperation` is a live, enforced boolean gate with 8+ call sites. |
| 3 | Fatigue gate | [03-fatigue-gate.md](03-fatigue-gate.md) | Hands fail at `fatigue >= 90` on both paths; the owner's continuation check drops the wellbeing test. |
| 4 | Daylight gate | [04-daylight-gate.md](04-daylight-gate.md) | `fieldHours` gates queued bind and active progress; no per-operator window (by design). |
| 5 | Queue selection | [05-queue-selection.md](05-queue-selection.md) | Starvation-aware selection advances to the next order; skips are silent. |
| 6 | System wiring | [06-system-wiring.md](06-system-wiring.md) | `createSchedulerSystem` wires `capacity.fieldHours` and the gates into every tick. |
| 7 | Negative probe | [07-negative-probe.md](07-negative-probe.md) | Unqualified/fatigued operators are refused at booking and never selected in dispatch (static evidence; probe not re-run). |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | Illegal binds are persisted as pauses/refusals and observable; resume decision inputs are hard-coded. |

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings and exact
file/symbol fixes, including the "Resolved since prior audit" subsection.

## Evidence labels

- **source-verified** — read in this checkout, with file/symbol and live-caller chain.
- **committed-artifact** — documented in `lat.md` or asserted by a committed test file (not executed).
- **runtime-probed** — none; no tests or dispatcher probes were run in this audit.
- **historical** — the prior report in this folder, treated only as a lead.

## Scope

Operator gating only. Home life, succession, nutrient/market/livestock tech trees are out of
scope except where operator gating directly changes them.
