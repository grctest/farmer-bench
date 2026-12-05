# Stage 5 — Pollinators and storage

Seed/rulesetId/opening scenario: not re-probed. Horizon: 365 days. Evidence: source-verified.

## Evidence matrix

| Path | Mechanism | Persisted state | Consumer | File:symbol | Class | Verdict |
|---|---|---|---|---|---|---|
| `manage_sprayer action=notify` | field must exist; seam must exist; **apiaryId never validated** (empty string accepted by registry default); free (cost 0); lifetime cap 12 notices | notice POLL-…-<len> with caller apiaryId verbatim | `pollinatorNoticeActive` (field-only match, ≤30d, same-year check `notice.yearIndex === clock.yearIndex` inside `now` arithmetic) | `engine/sprayer-hygiene.ts#notifyPollinators/#pollinatorNoticeActive`; registry notify case | source-verified | **Fail (integrity)** — L36-H1 |
| Bloom-spray outcome modification | covered ⇒ no 0.9 efficacy penalty (`bloomWithoutNotice` when apiary exists ∧ flowering ∧ !covered); bees: covered ⇒ drift health loss skipped that pass | — | `applySprayWorkOrderCore` (crop-operations:1002-1017); `bees.ts` coordinated flag (1110) | source-verified | Pass mechanics, compromised input (L36-H1) |
| Storage expiry/efficacy | records weighted by quantityL; factor 1 until expiry, then decays `(now−expiry)/180` floored at 0.5; expiry clamped same-year (Stage 2) | storage records never consumed/decremented | `sprayEfficacyMultiplier` at completion + agronomy read path | `sprayer-hygiene.ts#storageEfficacyFactor/#sprayEfficacyMultiplier` | source-verified | **Fail (linkage)** — L36-H2 |
| Storage alerts | expired records ⇒ medium alert per product | — | observation | `sprayerHygieneAlerts` | source-verified | Pass |

## Trace

**Invented coverage (L36-H1, ex-H-36-1 re-derived still open):** `notifyPollinators(state, fieldId, apiaryId, clock)` checks the field exists and the seam exists — nothing else about apiaryId. Registry passes `''` when omitted. `pollinatorNoticeActive` then matches on `notice.fieldId === fieldId` alone (apiaryId ignored), same calendar year and ≤30 days arithmetic (the yearIndex equality is redundant given `now` ordinal math, but harmless). One free call with any string — e.g. `"nonexistent"` or `""` — buys: removal of the 10% bloom efficacy penalty on bloom sprays, and hive-drift coordination credit in bees settlement. An expired notice (>30d) correctly reads uncovered; an unknown apiary cannot be distinguished from a real one anywhere downstream.

Storage arithmetic across year rollover (Stage 2 detail): expiry ordinal = `expiryYearIndex*365 + expiryDay` with expiryYearIndex frozen at storage year and expiryDay clamped ≤365, so shelf life bought late in a year collapses to ≤ year-end and next year the record is permanently "overdue" decaying to the 0.5 floor — quantity multiplied efficacy never reaches 0, and because records are never consumed or evicted, one old record permanently drags the quantity-weighted factor for that product. Alerts fire (`sprayerhygiene:expired:<product>`) but there is no tool to dispose/refresh a storage record except adding more records (cap 24, L36-M2).

## Gate verdict: Partially functional (mechanics live; coverage and storage integrity fail)
