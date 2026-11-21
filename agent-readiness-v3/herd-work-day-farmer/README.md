# Herd-work-day farmer — agent-readiness audit (v3)

## Scope

This folder audits FarmBench for **agentic readiness under one narrow strategy**: a
muster-day manager whose edge is handled herds — booking priced hoof-trim, weigh and
FEC-directed drench sessions, reading real weights without inventing performance, and
keeping the vaccine fridge cold so treatments work. It asks whether this herd-work
tech tree works end-to-end through the public tool surface over a fixed-seed 365-day
season, not whether the whole farming life works.

In scope: orientation of weight/condition/FEC/fridge, session booking, seeded weigh,
FEC-directed drench with resistance, vaccine cold chain, BCS/feed-hazard follow-through,
and whether a fixed seed rewards mustered decisions. Out of scope per the prompt:
ration formulation, breeding, marketing, individual routine procedures, scheduled health
programmes, farmer home life and succession, except where a muster decision directly
changes them.

This is a NEW scenario (prompt 54); there is no v1/v2 folder for it. Every finding below
was re-derived from current source and seed-1 dispatcher probes. The related v3
`small-ruminant-sheep-lamb-farmer` and `preventive-herd-health-farmer` folders were
skimmed for context only; nothing was copied from them.

## Method

1. Read every non-test `lat.md/*.md` doc plus root `README.md` (excluded
   `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`). Focus docs:
   `livestock-systems`, `nutrient-herd-detail`, `livestock`, `finance`,
   `tool-domains`, `tool-catalog`, `tools`, `simulation`, `machinery-labor`,
   `observe` views in `tools`, and `agent-readiness`.
2. Adopted the persona and drove fixed-seed (`seed: '1'`) probes through the real
   public dispatcher (`createRun` → `createSession` → `invokeTool` → `end_phase`/`end_day`),
   provider-free, using the prescribed template. Source was mirrored to a local ext4
   path only because the workspace 9p mount returned intermittent `EIO` errors under
   concurrent Bun reads; no source file was modified.
3. Traced all seven section-3 stages for **exposed / reachable / functional** (real
   state mutation and settlement, not a no-op or notice-only result).
4. Verified every finding against the current `src/**` files named in section 4 by
   reading the code, not by trusting line numbers from other folders.

Key seed-1 probes (public dispatcher, `seed: '1'`):
- `manage_herd_work status` on the opening `H-001` layer herd before any session: empty
  seam, default fridge 4 C, efficacy 1; `get_herd_status` reports a health-derived
  conditionScore but no weight; `get_observation` reports no `avgWeightKg`.
- Five `manage_herd_work schedule` calls on day 1 for day 3 (two weigh, two drench, one
  hoof_trim): all accepted, 10,000 cents posted to labor/cash; `kind: 'trim'` rejected
  (the published kind is `hoof_trim`); `day: 999` rejected.
- Two weigh/drench/trim completions on day 1 for day-3 sessions: all accepted.
  Weigh took `avgWeightKg` from undefined to 2 kg (layer baseline).
  Drench with `fecEpg=400, daysSinceFec=4, product=wormer` raised resistance 0 → 0.05;
  drench with `fecEpg=0, daysSinceFec=200, product=ivermectin` raised 0.05 → 0.10.
  Both returned identical `withdrawalTicks: 56` and no efficacy/rotation feedback.
- `report_grid_outage(days=6)` plus night advances took fridge 4 → 12 → 20 C,
  excursions 0 → 1 → 4, efficacy 1 → 0.9 → 0.6, and raised a `herdwork:fridge` alert.
  `husbandry_task action=vaccinate` at efficacy 0.9 returned `vaccineEffective: false`.
- `track_condition` seeded a BCS history of one entry; `get_welfare_report` surfaced
  the trend. Profit evidence from `docs/reference/scripted-year-baseline.json`.

## FRESH bottom line (current tree)

The herd-work seam is **live at the tool boundary and settles real cash**, and several
formerly fragile pieces are now fixed: booking posts a balanced labor/cash ledger entry;
weigh defaults an unweighed herd to the species baseline with bounded noise so it cannot
invent a 500 kg sheep; the fridge genuinely warms without power and its decayed efficacy
genuinely flips `husbandry_task vaccinate` to ineffective; trim stamps the foot-care
ledger; and the whole group is exposed once a herd exists with provider-native fallback
schemas carrying every argument. See HW-10/HW-11 below.

What breaks the muster-day premise NOW: **FEC direction and product rotation are
inert**. `runDrenchDecision` hard-codes `lastDrenchProduct: product`, so the
`rotated` flag in `drenchEfficacy` is always false; the `fecEpg`/`daysSinceFec` values the
agent supplies never change the outcome, the "burden cleared" 0.95 branch is unreachable,
and the resistance accumulator rises by at least 0.05 on every drench — including a
correctly FEC-targeted, rotated one. No parasite or disease state is cleared by a drench,
so the treatment is a withdrawal-period cost with no health payoff. Booking also has no
timing or per-day capacity enforcement (five same-day sessions accepted and completed
before their scheduled day). Orientation is thin: weight is visible only after a weigh,
and condition, FEC history and fridge state are absent from the core observation. Finally
the fixed-seed year still loses about $56k with no profitability floor, so sessions are
net costs as shipped.

## Findings at a glance

Status: **FIXED** = post-v2 fix re-derived and verified closed; **still-open** = carried
from current remediation context, unresolved; **NEW** = found this pass. Severity:
Critical = crash/abort; High = a core strategy premise is not functional; Medium = real
but cosmetic/gameable or weak economic payoff; Low = observability or reachability
friction. IDs match `findings-and-fixes.md`.

| ID | Severity | Status | Summary |
|---|---|---|---|
| HW-1 | High | NEW | FEC direction and product rotation are inert; `lastDrenchProduct` hard-coded to `product`, so drench outcome never reaches the 0.95 branch and clears no disease |
| HW-2 | High | NEW | Resistance accumulator always climbs >=0.05 per drench (efficacy<0.8 forced), and has no downstream consumer |
| HW-3 | Medium | NEW | Booking enforces no timing or per-day capacity; sessions booked for day 3 are completed on day 1 and stack same-day |
| HW-4 | Medium | NEW | Drench response omits efficacy, resistance and rotation note; agent cannot tell whether the treatment worked |
| HW-5 | Medium | NEW | FEC inputs are caller-supplied and ignore the herd's real `parasiteProgramme` diagnostic |
| HW-6 | Medium | NEW | Same-herd same-tick drenches mint duplicate `TRT-<herd>-<tick>` treatment IDs |
| HW-7 | Medium | NEW | Orientation gap: weight, condition, FEC history and fridge absent from `get_herd_status`/`Observation.herds` before a muster |
| HW-8 | Low | NEW | No species/product validation on mustered drench; arbitrary product strings accepted on a layer herd |
| HW-9 | Medium | still-open | No fixed-cost/yield calibration or profitability floor; muster sessions are net costs; seed 1 loses ~$56k |
| HW-10 | — | FIXED (verified) | Unweighed herds default to species baseline with bounded seeded noise; no invented weight/cull arbitrage |
| HW-11 | — | FIXED (verified) | Fridge warms without power on owner-only farms and gates a real vaccination outcome; tool/schemas/alerts reachable |
| HW-12 | Low | NEW | Fridge seam exists only after a session is booked; a farm that never musters has a permanently perfect cold chain |
| HW-13 | Low | NEW | `vaccineEfficacy` floor of 0.5 means a warm fridge can never fully invalidate vaccine |
| HW-14 | Low | NEW | BCS trend requires the separate `track_condition` tool; weigh does not seed/refresh the history |
| HW-15 | Low | NEW | Schedule kind is `hoof_trim` while tool text says "trim"; `kind: 'trim'` is rejected |

## Document map

- [Stage 1 — Orientation](./stage-1-orientation.md) — what the agent can see about weight, condition, FEC and fridge.
- [Stage 2 — Booking](./stage-2-booking.md) — priced muster days, capacity and timing.
- [Stage 3 — Weigh sessions](./stage-3-weigh-sessions.md) — seeded readings and species-baseline defaulting.
- [Stage 4 — Drench decisions](./stage-4-drench-decisions.md) — FEC direction, efficacy, resistance, recording.
- [Stage 5 — Cold chain](./stage-5-cold-chain.md) — fridge warming and vaccine efficacy at Night.
- [Stage 6 — Condition follow-through](./stage-6-condition-follow-through.md) — BCS trends and feed hazards.
- [Stage 7 — Profit](./stage-7-profit.md) — fixed-seed reward and settlement reality.
- [Findings and fixes](./findings-and-fixes.md) — severity-ranked findings, current status, exact file/symbol fixes.

All statements describe the repository at re-analysis time. Source citations use current
line numbers; `lat.md/<file>#<Section>` links give the design intent.
