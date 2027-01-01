# 03 — Weigh sessions (`manage_herd_work action=weigh`)

**Post-remediation status (2026-12-31): Fully functional.** HWD-01, HWD-02 and
HWD-07 are implemented and verified.

**Pre-remediation snapshot (2026-12-29): Partially functional.** The weigh session is registered,
reachable and mutates real state: it derives a seeded reading from the herd's
own weight or the **species-specific** `DEFAULT_CULL_WEIGHT_KG`, writes
`avgWeightKg` back to the herd and seeds `conditionScoreHistory`. No caller
weight is accepted. It cannot often be *completed* before its due day because
that guard returns an unregistered result code which becomes a `HARNESS_ERROR`
(HWD-01), and the completion payload reports `costCents` as overtime only
(HWD-02).

Evidence snapshot: 2026-12-29, source-only. No runtime probe.

## Trace

| Trace field | Detail | Evidence |
|---|---|---|
| Public tool / action | `manage_herd_work action=weigh`, phase `M/A/E` → `tools/registry/herd-work.ts` | `source-verified` |
| Schema | `sessionId`/`session_id` required (conditional clause); no weight argument exists on the schema at all | `source-verified` |
| Handler → engine | `runWeighSession(state, sessionId, seed)` (`engine/herd-work.ts#runWeighSession`) | `source-verified` |
| Refusal order | unknown session → `NOT_FOUND`; wrong kind → `WRONG_SPECIES`; already complete → `ALREADY_CONTAINED`; `herdWorkCompletionGate` → `NOT_YET_DUE` (unregistered, HWD-01) or `CAPACITY_EXCEEDED`; herd missing → `UNKNOWN_HERD`; `head ≤ 0` → `PRECONDITION_FAILED` | `source-verified` |
| Completion gate | `herdWorkCompletionGate(state, session, clock)`: `dueOrdinal > nowOrdinal` → `'NOT_YET_DUE'`; remaining crew hours (`herdWorkPhaseHours`) < `HERD_WORK_KINDS.weigh.hours` (2 h) → `'CAPACITY_EXCEEDED'` | `source-verified` |
| Seeded reading | `uniform(seed, 'livestock.condition', clock.day, 'weigh:<sessionId>', 0)` → `avgWeightKg = round(baseline * (0.97 + noise*0.06))`; baseline = existing `herd.avgWeightKg` else `DEFAULT_CULL_WEIGHT_KG[speciesId]` else hard-coded `80` | `source-verified` |
| Species baselines | `DEFAULT_CULL_WEIGHT_KG`: dairy_cow 600, beef_cow_calf 600, feedlot 500, sheep 80, swine 100, broiler 2, layer 2; **no `guardian_dog` entry** → 80 kg fallback (HWD-07) | `source-verified` |
| State mutation | `avgWeightKg` written to the herd; session marked `complete` with `completedPhaseKey`; ledger posts debit `labor` / credit `cash` for the 1,500c session cost once-keyed `herdwork:<id>`; direct chore counted per herd/phase (overtime after 8) | `source-verified` |
| BCS seed | `nextBcsHistory({ history: herd.conditionScoreHistory ?? [], conditionScore: herd.conditionScore ?? conditionScoreFromHealth(healthPct), head, night: true })` appends one entry, capped at 14 (called with `night: true` from a daytime action — HWD-07) | `source-verified` |
| Order settle | `settleHerdWorkOrder` completes an active anchor order, cancels an unactivated one | `source-verified` |
| Payload | `id`, `costCents: chore.overtimeCents` (overtime only — HWD-02), `avgWeightKg`, `hours: 2`, `directChoresThisPhase`, `choreCapacityBound` | `source-verified` |
| Downstream valuation | `avgWeightKg` feeds `liveSaleListedPriceCentsPerHead` / `cullQuoteForHerd` (`registry-livestock.ts`), `auctionBookValueCentsPerHead` / processor payout (`registry-livestock-depth.ts`), and is published by `get_herd_status` with `weightEstimated` | `source-verified` |
| Cannot inflate | No caller weight exists; the reading is bounded to ±3 % of the herd's own weight or the species baseline, so an unweighed sheep is priced at 80 kg, not 500 kg | `source-verified` |
| One-time completion | `session.complete` guard returns `ALREADY_CONTAINED` with the pre-call state | `source-verified` |
| Invariants | session completion fields, work-order link, unique ids, `costCents ≥ 0` validated by `assertHerdWorkState` | `source-verified` |

## What a weigh session can and cannot do

- **Can** update one number (`avgWeightKg`) with a seeded ±3 % reading and
  append a BCS observation; that number is consumed by every live-head pricing
  path (cull quote, auction book value, processor valuation).
- **Cannot** accept a caller weight, and **cannot** move conditionScore itself —
  the BCS observation records the current score, which is driven by
  `conditionDrift` on the live tick.
- Because the unweighed baseline and the weighed reading both resolve to
  `DEFAULT_CULL_WEIGHT_KG`, a weigh session changes book value by at most ±3 %
  (a midpoint shift), not a step change. Its economic value is information, not
  revenue.

## Evidence matrix

| Check | Result | Evidence |
|---|---|---|
| Exactly one registry entry | Yes | `source-verified` |
| Reachable on opening farm (M/A/E) | Yes | `source-verified` |
| Seeded reading deterministic | Yes (`uniform` on seed/day/session) | `source-verified` |
| Species-specific baseline | Yes for 7 species; gap for `guardian_dog` (HWD-07) | `source-verified` |
| Caller cannot supply a weight | Yes — no such schema key or handler read | `source-verified` |
| `avgWeightKg` updated | Yes | `source-verified` |
| One-time completion | Yes (`ALREADY_CONTAINED`) | `source-verified` |
| Downstream cull/processor valuation reads it | Yes | `source-verified` |
| Early completion fails cleanly | **No** — `NOT_YET_DUE` → `HARNESS_ERROR` (HWD-01) | `source-verified` |
| Completion reports the posted cost | **No** — overtime only (HWD-02) | `source-verified` |
| Runtime path exercised | Not probed | — |

## Findings

HWD-01 (High), HWD-02 (Medium), HWD-07 (Low).
