# Gate 3 — Progressive and bounded

Verdict: **Pass** for clamps.

| Trace field | Value |
|---|---|
| Handler | `livestock-reserves.ts#conditionDrift` (:138), `#dailyMortality` (:196). |
| Engine mutation | feed shortfall −0.25×(1−feed), water −0.35×(1−water), thermal −0.15×, disease −0.2× on condition delta (:160-175); mortality adds feed 0.02 / water 0.035 / condition / health / thermal / crowding / disease terms (:215-239). |
| Bounds | condition clamped 1..5 (:182); health delta clamped [−2, 0.5] (:183-184); `healthPct` clamped 0..100 in grade (:370-372). |
| Ration | `evaluateRation` (:210), `rationSwitchPenalty` (:460), `sizeWater` (:490), `heatIntakeFactor` (:925). |
| Bunk space | `BUNK_CM_PER_HEAD` (:719), `assessBunkSpace` (:743) called from `tools/registry/foundation.ts:350`. |
| Evidence class | **source-verified**. |
