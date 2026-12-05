# Stage 2 — Deadlines

Verdict: **Partially functional**. The 24–72h severity-scaled window is
implemented in one authority (`deadStockDeadlineHours`) and consumed by the
stale clock, predation gate, observation, and waste inspection, but the
husbandry-task clock ignores herd severity, the preview hard-codes 2 days,
and same-day pairing (`>` vs `>=`) splits the surfaces.

## Evidence matrix

| Tool / schema | Registration | Handler | Mutation | Night caller | State | Observation | Ledger | File:symbol | Verdict / class |
|---|---|---|---|---|---|---|---|---|---|
| `disposalClock` (husbandry dispose path) | body internal `husbandry_task` | `animal-care` handler | late fine 15000c when `DISPOSAL_LATE` | — | movements/care ordinals | result `disposal{code,fineCents,daysSinceDeath}` | method + fine postings | `engine/livestock-husbandry.ts:1461-1521`; `tools/registry/animal-care.ts:646-727` | Partial — DS-G3 |
| `staleDisposalClock` + preview | engine | preview read | none (preview) | compounding Night | paired remaining deaths | preview fields stage 1 | none (preview) | `engine/livestock-husbandry.ts:1562-1636` | Partial |
| `deadStockDeadlineHours` / `deadStockCompliance` | waste authority | pure | — | waste Night inspection | severity from health/disease | deadlineHours everywhere | duty charge if sampled (stage 6) | `engine/waste-system.ts:335-357,320-333` | Pass (single authority) |
| `deadStockDisposalGate` | predation | pure read + Night notice | none | `advancePredationNight` overdue notices | paired remaining | `DEAD_STOCK_OVERDUE` notice | none | `engine/predation.ts:613-651,800-823` | Partial (registered herds’ tick only — see trace) |

## Trace

- Severity: `deadStockConditionSeverity` (waste:320-333) — disease severity
  if present, else `(100−health)/100`, else 0.5 midpoint. Deadline hours
  `24 + 48×severity` (336-346) → 24h (healthy-severe end? formula: severity
  0→24h, 1→72h; note higher condition-severity yields *longer* window in
  this encoding — published as 24–72h window, lat `environmental-systems`).
  Ordinal granularity is whole crop-days (`hoursElapsed = ordinalDiff×24`),
  so intra-day phase timing never matters: a death at Night day D is 24h old
  at morning D+1 regardless of phase.
- **Same-day pairing split (DS-G2a, Medium):** `pairedDisposalClear`
  (`care.ts:725-744`) clears a death only with a disposal ordinal **strictly
  greater** (`findIndex(o => o > death)`). A disposal recorded the same
  crop-day as the death movement (daytime assist/copper-adjacent deaths, or
  any same-day record) therefore never pairs in `staleDisposalClock`,
  predation gate, or `uncollectedCarcassCount` — while the observation slice
  uses `>=` and reports `disposed:true`. Night deaths (stamped day D) pair
  normally with next-morning D+1 disposal.
- **Severity ignored on husbandry door (DS-G3a, Low):** `animal-care` calls
  `disposalClock` without health/disease (658-662) → severity defaults 0.5 →
  always 48h for the 15000c late fine, even when the herd-severity deadline
  is 24h. `staleDisposalClock` derives severity from the herd (1582-1586).
- **Preview deadlineDays fixed 2 (DS-G3b, Low):** `disposalCompoundingPreview`
  reports `DISPOSAL_COMPOUND_DEADLINE_DAYS=2` (1617,1627) regardless of the
  severity-scaled deadline `staleDisposalClock` actually used (1586).
- Days-late: `max(1, floor(daysSinceDeath − deadlineDays))` (1591) — first
  stale Night already charges daysLate=1 (stage 4). Routine vs late:
  `disposalClock` codes `DISPOSAL_ROUTINE/OK/LATE` (1446-1451) with
  `LATE_DISPOSAL_FINE_CENTS=15000` (1454), distinct from compounding (stage 4).

## Gates

Effective: Partial (one authority, three consumers with two modelling
deviations). Observable: Partial (same-day disagreement). Repeatable ✓ next-day path.
