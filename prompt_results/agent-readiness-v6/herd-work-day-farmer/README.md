# Herd-work-day farmer - readiness audit

Persona: a muster-day manager whose edge is handled herds - booking hoof-trim, weigh and FEC-directed drench sessions, reading real weights without inventing performance, and keeping the vaccine fridge cold.
Prompt: `prompts/scenario-prompts/54-herd-work-day-farmer.md`.

## Fixed setup record

- Seed: `1`. Ruleset: `realism_v1` (the only ruleset, `src/farmbench/engine/run-config.ts#resolveRunConfig`).
- Opening: canonical `standard` opening (`src/farmbench/engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`), livestock domain active when a herd exists.
- Horizon: 365 days / 1,460 ticks (`src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR`, `#TICKS_PER_CROP_YEAR`).
- No runtime probe was authorized or run. Runtime behavior is **not re-probed**.

## Overall verdict: Partially functional

- Technical support: **partially functional (source-verified)**. The muster loop is real: one herd-gated `manage_herd_work` tool dispatches schedule/weigh/trim/drench/status, sessions are capacity- and due-gated, completion is one-time, drench records a withdrawal, and the fridge cold chain feeds the shared vaccine-efficacy read used by both vaccination paths. Four material defects remain: the cold chain is a one-way ratchet with no restock or recovery (High), persisted drench resistance is never consumed by efficacy (Medium), a booking posts cash with no work order, activation path, cancel or refund (Medium), and a weigh on an unweighed herd stamps the mature species cull weight instead of an age-structured reading (Medium).
- Economic result: **not established**. No fixed-seed 365-day run was executed.

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Functional (source-verified) |
| 2 Booking | [stage-2-booking.md](stage-2-booking.md) | Partially functional - sunk cash, no activation/cancel |
| 3 Weigh sessions | [stage-3-weigh.md](stage-3-weigh.md) | Partially functional - mature-default weight |
| 4 Drench decisions | [stage-4-drench.md](stage-4-drench.md) | Partially functional - resistance not consumed |
| 5 Cold chain | [stage-5-cold-chain.md](stage-5-cold-chain.md) | One-way ratchet (High) |
| 6 Condition follow-through | [stage-6-condition.md](stage-6-condition.md) | Functional (source-verified) |
| 7 Profit | [stage-7-profit.md](stage-7-profit.md) | Not established |

Findings: [findings-and-fixes.md](findings-and-fixes.md) - **Critical 0, High 1, Medium 4, Low 0**.
Method: [verification.md](verification.md).
