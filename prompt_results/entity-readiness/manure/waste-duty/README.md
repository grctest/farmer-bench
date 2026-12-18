# Waste duty (`waste duty`) entity audit

- Prompt: `prompts/plan-prompt/manure-06-waste-duty.md`
- Evidence frame (recorded, **not executed**): seed `1`, `standard` ruleset, default opening scenario, 365-day horizon.
- Method: source-first static audit. No `bun test`, no full check chain, no live model provider, no fixed-seed dispatcher probe (none authorized). Runtime behavior was **not re-probed**.
- Labels: current source statements are **source-verified**; statements carried from the earlier report in this folder are **historical**; committed JSON artifacts are **committed-artifact**. There is no `runtime-probed` evidence in this run.
- Prior folder contents were treated as historical leads only. The old single `stages.md` has been superseded by one document per stage.

## Overall verdict

**Partially functional**

- **Technical support:** the entity has a complete, live caller chain for all nine stages — registration/duty identity, Night fill and overflow fine, haul/compost/land return, deadlines with dated notices, state-derived setback/winter gates, a live Night tool path (`advanceWasteNightTick` via `finance/lending-night.ts`, `wasteInspectionOutcome` via `automation.ts`), observation, invariants and NAV buckets. Core-loop blockers are absent.
- **Economic result:** not established. No fixed-seed 365-day run was executed, so neither entity profitability nor technical viability at terminal state is claimed. Source arithmetic proves the posted amounts are integer cents and the premiums/fees/fines are rule-owned, but cannot prove a dispatcher path succeeds.

Two material economic defects prevent **Fully functional**: one uncontained spill is settled by two independent Night paths (F-WD-01), and the pollution-rider cap is re-used on every spill rather than consumed (F-WD-02). One Medium idempotency gap (F-WD-03) and three Low drift/schema gaps follow.

## Findings

| ID | Severity | Summary |
|---|---|---|
| F-WD-01 | High | Two live Night paths both post spill inspection liability; the automation path bypasses the per-tick cap, the rider and the once-key. |
| F-WD-02 | High | Pollution-rider cap is subtracted from every spill with no consumed-coverage state; one premium nets unlimited spills. |
| F-WD-03 | Medium | `collect_waste` charges the duty with no `onceKey` or same-day guard; a repeat call posts 4,000c again. |
| F-WD-04 | Low | Stale table premise: `waste duty` is a `WasteDutyKind`, not a `MANURE_STORAGE_KINDS` row or `MANURE_PROFILE_BANDS` profile; no manure spread work order exists. |
| F-WD-05 | Low | `contain_spill` reads `dutyKind`/`duty_kind` but its provider-facing schema omits them. |
| F-WD-06 | Low | "Insufficient spreader capacity" guard path is not modeled for manure spreading. |

Details and exact fixes: [findings-and-fixes.md](findings-and-fixes.md).

## Stage documents

1. [Identity and registration](stage-01-identity-and-registration.md)
2. [Daily generation and storage dynamics](stage-02-daily-generation-and-storage.md)
3. [Hauling, composting and land return](stage-03-hauling-composting-land-return.md)
4. [Compliance and deadlines](stage-04-compliance-and-deadlines.md)
5. [Application gates and setbacks](stage-05-application-gates-and-setbacks.md)
6. [Live path versus advisory](stage-06-live-path-versus-advisory.md)
7. [Observation and alerts](stage-07-observation-and-alerts.md)
8. [Failure modes and recovery](stage-08-failure-modes-and-recovery.md)
9. [Profit, invariants and repeatability](stage-09-profit-invariants-repeatability.md)

Method and limits: [verification.md](verification.md).
