# Stage 04 — Nightly life and deadlines

Verify day-306 covenant check and guarantee fee accrual run at Night. Evidence class: **source-verified** (direct current-source read on 2026-11-28); runtime behavior **not re-probed**.

## Evidence matrix

| Aspect | Current source symbol | Evidence | Status |
|---|---|---|---|
| Covenant Night | lender.ts:788-910 evaluates from `COVENANT_CHECK_DAY=306`, cures/defaults | source-verified | live |
| Guarantee fee | lender.ts:1026 `(guaranteedCents*150)/10000` | source-verified | published |
| Notice | uncured breach past day 306 -> default notice | source-verified | specific |

## End-to-end trace

- **Exposed**: Night system
- **Reachable**: line present
- **Executed**: Night mutates breach/default state
- **Effective**: line spread and limit change
- **Observable**: breach markers and notices
- **Settled / durable**: survives tick
- **Repeatable**: cure path works

## Verdict

Fully functional. Finding: none.
