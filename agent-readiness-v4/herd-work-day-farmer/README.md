# Herd-work-day farmer — agentic readiness audit (v4)

A fresh current-state audit of whether a muster-day manager can book hoof-trim/weigh/drench sessions, read real weights, apply FEC-directed drenching with resistance awareness, and keep the vaccine fridge cold through a 365-day dispatcher season. v4 re-derives every v3 finding against current source.

## Scope

- In scope: weight/condition/FEC/fridge orientation, session booking, seeded weigh, FEC-directed drench and resistance, cold chain, BCS/feed-hazard follow-through, fixed-seed profit (`prompts/54-herd-work-day-farmer.md` §3).
- Out of scope: individual routine procedures, health programmes, rations, marketing, home life and succession (§5).

## Method

1. Read `prompts/54-herd-work-day-farmer.md` in full; read the v3 folder fully; consulted v1/v2 for reference. Read `CHANGELOG.md` and `lat.md/agent-readiness.md` (V2 re-analysis, Post-v2, Final, V3 scenario sweep, V3 findings remediation).
2. v1/v2/v3 fixes were consulted and re-verified against current source. Every v3 finding was re-opened in `src/`; shipped v3 regressions (`tests/unit/engine/v3-livestock-fixes.test.ts`, `tests/unit/engine/v3-crossfile-notes.test.ts`) were read as corroborating evidence.
3. Runtime limit: no new fixed-seed dispatcher probe was run ("source- and regression-test-verified, runtime not re-probed").

## Fresh bottom line

**The v3 headline defect is gone.** HW-1 and HW-2 (High) are FIXED: `runDrenchDecision` now reads the real `lastDrenchProduct`, passes it to `drenchEfficacy`, derives `rotated`, returns efficacy/resistance/note, and applies `resistanceRisk`-driven selection pressure that a rotated targeted drench can reduce (`engine/herd-work.ts:252-324`), verified by `tests/unit/engine/v3-livestock-fixes.test.ts:186-262`. HW-5 is FIXED (tool derives FEC from `parasiteProgramme`), HW-6 FIXED (treatment id includes session id), HW-13 FIXED (`vaccineEfficacy` has no 0.5 floor), HW-15 FIXED (`trim` alias accepted). HW-9 is PARTIAL (published flags verified bidirectionally, 2/3 profitable, seed 1 unprofitable).

**Still open:** weigh/trim completions still lack scheduled-day gating and there is no hours/crew capacity budget (HW-3, partial — drench has a `NOT_YET_DUE` gate); orientation still omits weight and fridge from `get_herd_status` (HW-7, partial); no species/product validation on drench (HW-8); the fridge seam still no-ops until a session is booked (HW-12); and weigh does not seed BCS history (HW-14). No NEW or REGRESSED defect was found.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| HW-1 | High | FIXED | FEC direction and product rotation are real. |
| HW-2 | High | FIXED | Resistance accumulator uses risk and can fall on rotation. |
| HW-3 | Medium | still-open (partial) | Drench day gate added; no capacity/hours budget. |
| HW-4 | Medium | FIXED | Drench result reports efficacy, resistance, rotation, note. |
| HW-5 | Medium | FIXED | FEC defaults to recorded `parasiteProgramme`. |
| HW-6 | Medium | FIXED | Treatment ids unique within a tick. |
| HW-7 | Medium | still-open (partial) | Condition/drench/housing in status; weight/fridge missing. |
| HW-8 | Low | still-open | No species/product validation on drench. |
| HW-9 | Medium | PARTIAL | Published flags verified bidirectionally; 2/3 profitable, seed 1 unprofitable, no muster band. |
| HW-10 | — | FIXED | Unweighed herds default to species baseline (carried). |
| HW-11 | — | FIXED | Cold chain is real and gating (carried). |
| HW-12 | Low | still-open | Fridge seam only exists after a session is booked. |
| HW-13 | Low | FIXED | `vaccineEfficacy` no longer floored at 0.5. |
| HW-14 | Low | still-open | Weigh does not seed BCS history. |
| HW-15 | Low | FIXED | `trim` now accepted as an alias of `hoof_trim`. |

## Document map

| Document | Stage |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Weight, condition, FEC, fridge visibility |
| [stage-2-booking.md](stage-2-booking.md) | Priced muster days, capacity, timing |
| [stage-3-weigh-sessions.md](stage-3-weigh-sessions.md) | Seeded readings and baseline defaulting |
| [stage-4-drench-decisions.md](stage-4-drench-decisions.md) | FEC direction, efficacy, resistance, recording |
| [stage-5-cold-chain.md](stage-5-cold-chain.md) | Fridge warming and vaccine efficacy |
| [stage-6-condition-follow-through.md](stage-6-condition-follow-through.md) | BCS trends and feed hazards |
| [stage-7-profit.md](stage-7-profit.md) | Fixed-seed muster payoff |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings and exact fixes |

## Severity legend

- **High** — a core strategy premise is not functional.
- **Medium** — real but cosmetic/gameable or weak economic payoff.
- **Low** — observability or reachability friction.
- Status: **FIXED** verified closed; **PARTIAL** sub-item closed but headline goal unmet; **still-open** re-confirmed present; **NEW**/**REGRESSED** none here.
