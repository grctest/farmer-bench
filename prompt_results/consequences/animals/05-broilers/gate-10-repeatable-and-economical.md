# Gate 10 — Repeatable and economical

Verdict: **Not verifiable** (no probe).

| Trace field | Value |
|---|---|
| Second batch | hatchery capacity up to 12 batches (`MAX_POULTRY_BATCHES`, poultry.ts:32); growout 63d; a second cycle is structurally possible. |
| Terminal state | not reached/probed over 365–730 days. |
| Guard paths | `HOUSING_FULL` on over-cap placement (:357-362); `IMMATURE_BATCH` before market; `processor capacity booked` before head removal; `PRECONDITION_FAILED` on duplicate chores. Fail safely. |
| Economic separation | feed/labour/disposal postings are distinct from meat-chicken revenue; full viability not verified. |
| Evidence class | **source-verified** for guards; **not verified** for repeatability/economics. |
