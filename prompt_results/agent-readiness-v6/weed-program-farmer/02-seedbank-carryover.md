# Stage 2 — Seedbank and carryover

| Element | Evidence (source-verified) |
|---|---|
| Tool/schema | No direct advance tool; state written by Night agronomy and completions |
| Engine | advanceWeedSeedbank (soil.ts:1249-1266): growth=(escaped?0.06:0.01)*days, **control = controlled?0.18:0 (NOT scaled by days)**, cover=0.05*days. decayHerbicideCarryover (:1324-1340): daily=min(0.5,0.02+OM*0.006), result=current*(1-daily)^days |
| Night caller | createAgronomySystem (agronomy.ts:1371-1387): every tick, days=1/4 (AGRONOMY_TICKS_PER_DAY=4, :436), escaped = stand && !weedControl && stage≠failed, controlled=weedControl, coverCrop = crop∈{cover_mix,alfalfa}. Carryover same days scaling (correct exponential form) |
| Units arithmetic | Per day (4 ticks): escaped growth +0.06/day; bare +0.01/day; cover −0.05/day. Controlled: −0.18 **per tick** → −0.72/day, and weededRecently stays true 21 days (WEED_CONTROL_FRESHNESS_DAYS=21, :434,453-467) → one pass pins seedbank at 0 for ~21 days (84 ticks × 0.18 >> range). Mechanical completion *also* cuts seedbank immediately (mechanicalSeedbankAfter) — double count |
| Completions feeding it | Mechanical weed: mechanicalSeedbankAfter(seedbank, efficacy*timing*resistanceShare) (crop-operations.ts:1664-1670); failed: spreads (+damage). Spray: effective small-weed herbicide leaves seedbank unchanged; only underdose/efficacy<0.85 adds escapes, large-stage cuts to max(0.35,×(1−0.3eff)) (:1107-1124). Till: ×weedMultiplier (:1835,1874) |
| Persisted/invariants | field.weedSeedbank/herbicideCarryover optional 0..1 (invariants.ts:634ff); survives year boundary (no year reset in Night path; bare-field growth continues) |
| Observation | projectWeedSeedbank multi-season advisory (soil.ts:1273-1321) wired in observe-alerts.ts:2096-2163; writes nothing |
| Ledger/NAV | Indirect via seedbankPenalty 0.2*seedbank in fieldPestQuality (agronomy.ts:965) and yield weed factor |
| file:symbol | soil.ts#advanceWeedSeedbank, #decayHerbicideCarryover, #projectWeedSeedbank; agronomy.ts#createAgronomySystem, #weededRecently |
| Evidence | source-verified (arithmetic from source constants) |
| **Gate verdict** | **Fail (Effective)** — H-41-1: per-tick vs per-day unit bug on control term makes mechanical control ~12× stronger than the stated 0.18/pass and herbicide comparatively inert on seedbank |
