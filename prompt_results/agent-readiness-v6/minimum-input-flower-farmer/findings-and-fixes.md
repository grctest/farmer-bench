# 93 — Findings and fixes (ranked)

All **source-verified**; runtime not re-probed; regressions proposed only.

## Critical

### M93-01 — Absent/lean cooler blocks the entire persona loop (MI-05 expanded)
- Evidence: harvest completion queues without a serviceable cooler and mints no lot (`crop-completion.ts:1399-1432`); `hold_flowers` refuses without one (`storage.ts:1257-1263`); `sell_direct` refuses without one (`market-channels.ts:681-696`); the only cooler spec is fixed 400,000¢ / 2,400 bunches / ~1,100¢/day operating base (`infrastructure-assets.ts:344-362`) — no lean size exists.
- Fix: add an explicit no-cooler holding mode: (a) harvest completion accepts `holdingMode:'no_cooler'` (or a published lean spec) stamping `holdingTempC=NO_COOLER_TEMPERATURE_C` with **no** structure link; (b) `hold_flowers` accepts a `mode:'ambient'` action writing `holdingMode:'no_cooler'` on storageQuality; (c) `sell_direct` cooler gate passes when lot `holdingMode==='no_cooler'` (decay already applied at Night). Alternatively publish a small-cooler build spec (e.g. 300 bunches) — but the persona asks for absent, so (a)–(c) is the faithful fix.
- Regression (+): no-cooler farm: plant → cut mints bunch lot → Night decay at 24°C → sell_direct florist_c settles cash once. (−): lot held ambient past vase life downgrades to cull and only `flower_cull`/disposal clears it; cooler-held lots unchanged.

## Medium

### M93-02 — `holdingMode` is never persisted; no-cooler decay reachable only by accident (MI-05 literal half)
- Evidence: `holdFlowers` writes temp/Rh/structure only (`storage.ts:1296-1308`); storage-quality type has no `holdingMode` field (grep-verified); Night re-derives mode from linked structure/temp presence (`crop-quality.ts:1253-1277`), so fresh lots stamped with cooler temp decay as "cooler" even if never held or the cooler later fails.
- Fix: add `holdingMode?: 'cooler'|'no_cooler'` to `InventoryStorageQualityState` (`engine/state/storage-state.ts`), write it in whole-field harvest completion, zoned commit, and `holdFlowers`; Night reads the persisted field first.
- Regression (+): held lot's decay mode survives cooler failure as `no_cooler` with accelerated downgrade. (−): unheld fresh lot defaults cooler mode as today.

### M93-03 — Zoned path bypasses cooler gate and cut labour (parity hole that also leaks the lean path)
- Evidence: zoned commit mints flower lots with no cooler gate/labour posting (`crop-zone-commit.ts:343-488`); zoned lots carry no temp stamp so Night decays them `no_cooler` (`crop-zones.ts:1082-1091`).
- Fix: apply the same completion gates as whole-field (either both require cooler, or both accept explicit `no_cooler` per M93-01) and post per-cut labour in zoned commit.
- Regression (+): zoned and whole-field cuts produce identical gate/labour outcomes for same inputs. (−): zoned cut without cooler and without no-cooler election queues like whole-field.

### M93-04 — Enterprise budget excludes owner labour (persona's defining cost)
- Evidence: budget labour sums employed postings only (`flower-enterprise.ts:600-609`); owner fallback posts cash labour outside postings (`crop-completion.ts:1560-1580`).
- Fix: include fallback `Flower cut labour (<order>)` ledger credits in `flowerEnterpriseBudget.labourCents` (memo-prefix sum like cooler costs at `:193-213`), or record fallback as a posting record.
- Regression (+): owner-cut-only farm budget margin matches ledger-derived margin. (−): employed farm unchanged, no double count.

### M93-05 — Cheapest-seed discovery is misleading (per-seed ≠ per-acre)
- Evidence: 8¢×45,000=360,000¢/ac vs 12¢×18,000=216,000¢/ac (`seed.json:246-276`, crop seed rates).
- Fix: publish `costCentsPerAcreAtReferenceRate` in `get_input_market`/crop-guide seed rows (catalog-derived, no new authority).
- Regression (+): agent ranking by per-acre cost picks sunflower_flowers for minimum cash/acre. (−): per-seed prices unchanged.

## Low

### M93-06 — Per-cut quality reset caps the no-input penalty (design note)
- Evidence: reset at `crop-completion.ts:1536`; flower weights pest .13/nutrient .12 (`phenology.ts:799`).
- Fix: none required for correctness; document in crop guide that skipping inputs is priced per cycle, or carry a decaying fraction of prior-cycle quality if the design intends cumulative stress.
- Regression (+): two-cycle no-input stand shows measurably lower grade than sprayed baseline in a fixed-seed harness (runtime proposal). (−): resets remain bounded/non-negative.

### M93-07 — Employed-cut path needs worker+PPE; owner path diverges in hours/value treatment
- Evidence: `labor.ts:241-266` gates; hours cap 24 (`:188-192`); value factor floor 0.5 (`:195-203`).
- Fix: surface gate reasons in harvest booking response (already returns reasons from posting helper — verify tool echoes them), and align budget (M93-04).
- Regression (+): booking without PPE/worker returns actionable reason, owner route still settles. (−): employed path unchanged.

## Resolved (verified present)

MI-04 owner/employed labour ledger lines · MI-06 `flower_cull` outlet · AUD-03 standing block · HI-04 transplant crops (optional path) · AUD-02 flower heat branch (prompt note stale).
