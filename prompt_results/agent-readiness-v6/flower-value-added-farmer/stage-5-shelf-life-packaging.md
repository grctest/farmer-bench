# 97 Stage 5 — Shelf life and packaging

Seed `1` / single ruleset / 365d. Runtime not re-probed; **source-verified**.

| Gate | Verdict | Evidence |
|---|---|---|
| Exposed | Pass | `packaged` boolean on `process_value_added_batch` (tool :113; fallback schema :248) — VA-04 is **resolved** in current source (prompt note "tool passes four args" is stale) |
| Reachable | Pass | Packaging is opt-in per batch; no extra prerequisite |
| Executed | Pass | `packaged` → cost `3c/kg` (`PACKAGING_COST_CENTS_PER_KG`, `value-added-processing.ts:294,749-751`), `+7` days shelf (`PACKAGED_SHELF_LIFE_BONUS_DAYS`, :295,793-794), `packagingState{packaged,costCents}` persisted on batch (:797-799) |
| Effective | Pass | Shelf lives: bouquet 10d, wreath 14d, dried 365d (+7 packaged). `advanceProcessingNight` haircuts expired lots once: `SHELF_LIFE_SPOILAGE_SHARE=0.6` (:293,919-994), `spoiled` flag prevents a second write-down; cash-neutral `losses`/`inventory` posting (:948-967) |
| Observable | Pass | `valueAddedAlerts` + `VALUE_ADDED_PENDING_EXPIRY_DAYS=7` (`observe-alerts.ts:1958-1979`); specialty sale discloses `packaged/packagingCostCents/shelfLifeDays` (`markets-specialty.ts:1727-1737`); postharvest graded lots age out at 7d via `advancePostharvestNight` (`postharvest.ts:177,651`) |
| Settled/durable | Pass | Night caller is live on owner-only farms too: `runNightDomainPasses → advanceProcessingNight` (`labor-system.ts:831,922-939`) |
| Repeatable | Pass | `disposeExpiredFinishedGood` removes lot+batch once-keyed (:996-1071); sold/disposed batches are pruned without recycling the id high-water mark (:475,774-779) |

Packaging has a real state effect (cost + dated life + disclosure), not a label. No stage-5 finding.
