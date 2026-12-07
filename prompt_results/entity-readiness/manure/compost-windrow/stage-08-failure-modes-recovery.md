# Stage 8 - Failure modes and recovery

## Verdict: partially functional

Most rejections are specific and non-destructive. The exceptions are the
unsupported-species silent loss and the same-day nutrient mint; spreader
capacity is not modelled at all.

## Evidence matrix

| Failure | Trigger | Result | Non-destructive? | Recoverable? | Source | Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| Overflow (feeding facility) | facility full | fine + notice (stockpile audit) | yes | free headroom | `manure-storage.ts:577-624` | source-verified |
| Pile cap | 12 windrows | `RECORD_CAP_EXCEEDED` | yes | apply existing | `manure-storage.ts:876-878` | source-verified |
| Insufficient feedstock | `feedstockKg > levelKg` | `INSUFFICIENT_INVENTORY` | yes | haul/apply less | `manure-storage.ts:873-875` | source-verified |
| Turn too soon | < 7 days | `PREREQUISITE` | yes | wait | `manure-storage.ts:941-945` | source-verified |
| Apply uncured | `!cured` | `NOT_READY` | yes | turn/cure | `manure-storage.ts:988` | source-verified |
| Unknown field | bad id | `UNKNOWN_FIELD` | yes | resend | `manure-storage.ts:990` | source-verified |
| Amendment window | flowering/grain_fill/mature | `OUT_OF_WINDOW` | yes | wait | `soil-amendments.ts:235-237` | source-verified |
| Unsupported feedstock | e.g. sheep | `OK`, cash charged, windrow removed, no nutrients | **no** | none | `manure-storage.ts:1035-1108` | source-verified |
| Spreader capacity | n/a | not modelled | n/a | n/a | `registry/manure.ts:735` | source-verified |
| Caller-forged nutrient | caller kg | recomputed from profile | yes | resend | `registry/manure.ts:416-433` | source-verified |

## Trace

- The amendment idempotency branch returns `ok: true` (`soil-amendments.ts:261`) rather than a distinct "already applied" code, which is why the same-day repeat is invisible to the agent -> CW-01.
- The unsupported-species path is the only silent state/money loss -> CW-02.
- No caller-supplied nutrient or price value survives: nutrients come from the profile and the amendment price from the catalog.
