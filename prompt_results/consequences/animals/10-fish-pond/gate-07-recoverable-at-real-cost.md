# Gate 7 - Recoverable at real cost

Care, ration correction, water wait, rebuild and replacement must be reachable, bounded and charged
once; recovery must not erase history.

| Recovery | Cost / bound | Evidence |
|---|---|---|
| Care + ration | 500c per pond-day; `ALREADY_CARED` same-day guard; ration plan/under/over | animal-enterprises.ts:1469-1548 |
| Aeration | 800c + worker; +30 oxygen; once per day (`ALREADY_AERATED`) | 577-636 |
| Disease treatment | 1,200c + worker; -50 disease, +5 health; once per day | 639-699 |
| Structure repair | 400c per restored condition point; clamped to missing points | 707-780 |
| Water wait | Night allocation recovers when drought/rights allow | 480-519 |
| Rebuild / replace | New pond capital 400,000c/acre (MAX_FISH_PONDS 20) | 1118-1219 |

Recovery preserves history: repair only restores structure condition; residue, worst-night deaths and lot grades are retained. Same-day stamps prevent double-charge.

## Verdict: Partially functional
All paid recoveries exist and are bounded once per day. No recovery outlet exists for a harvested grade-C lot (F3), and aeration/treatment do not consume labour hours (F8).
