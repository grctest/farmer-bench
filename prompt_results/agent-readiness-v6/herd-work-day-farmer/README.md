# The herd-work-day farmer — agentic readiness audit

Narrow-strategy audit of FarmBench for an AI muster-day manager: book hoof-trim, weigh and FEC-directed drench sessions, read real weights, and protect vaccine efficacy with a cold chain, over a 365-day season.

## Overall verdict

**Partially functional** (original verdict -> enhanced verdict: Partially functional -> Partially functional, unchanged).

- **Technical support:** The muster loop is real: `manage_herd_work` dispatches schedule/weigh/trim/drench/status (`tools/registry/herd-work.ts:88-244`), sessions are priced and posted (`engine/herd-work.ts#scheduleHerdWorkDay`), weigh readings are seeded from persisted weight rather than caller input (`#runWeighSession`), drench decisions derive FEC from persisted diagnostics (`tools/registry/herd-work.ts#derivedFec`), and the fridge warms at Night from `createLaborSystem` (`engine/labor-system.ts:513`). Booking creates no scheduler work order (HW-01), a caller skill is dropped without being echoed (HW-02), cold-chain efficacy never reaches the disease roll (HW-03), and the fridge penalty has no recovery path (HW-04).
- **Economic viability:** **Not verifiable.** No fixed-seed 365-day muster margin exists; the reference year is not persona evidence.

## Enhancement pass

Re-verified against current source (no runtime re-probe). Counts: **confirmed 6 · corrected 1 · invalidated 1 · new 1**. HW-05 was invalidated (the weigh session now seeds the BCS buffer), HW-03 was re-graded Medium -> Low (cold-chain efficacy reaches disease through stored vaccination records; only an optional direct parameter is unwired), and NEW-01 adds the lifetime session-cap lockout. Verdict unchanged: Partially functional.

## Index

| Stage | Document | Result |
|---|---|---|
| 1 Orientation | `stage-01-orientation.md` | Fully functional |
| 2 Booking | `stage-02-booking.md` | Partially functional |
| 3 Weigh sessions | `stage-03-weigh-sessions.md` | Partially functional |
| 4 Drench decisions | `stage-04-drench-decisions.md` | Partially functional |
| 5 Cold chain | `stage-05-cold-chain.md` | Partially functional |
| 6 Condition follow-through | `stage-06-condition-follow-through.md` | Partially functional |
| 7 Profit | `stage-07-profit.md` | Not verifiable |

Findings: `findings-and-fixes.md`. Verification record: `verification.md`.

## Fixed evidence setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. No dispatcher probe was authorized; runtime is **not re-probed**.
