# Gate 2 — Immediate and stateful

Verdict: **Partial**.

| Trace field | Value |
|---|---|
| Handler | `livestock-reserves.ts#conditionDrift` (:138); `grazing.ts#penManureKgPerDay` (:595). |
| Engine mutation | condition ±0.02 base, minus feed/water/thermal/disease/deficiency penalties (:155-181); manure kg accrues from head × per-head × capture share. |
| Persisted state | `HerdState.conditionScore`, `healthPct`, manure storage; `disease.quarantined`. |
| Grade input | `swineCarcassGradeForHerd` reads `avgWeightKg`, `conditionScore` (or health-derived), `healthPct`, `quarantined` (livestock-processing.ts:382-390). |
| Observation | `herdRationStatus` (:1534). |
| Exact symbols | `conditionDrift` (:138), `swineCarcassGradeForHerd` (:382). |
| Evidence class | **source-verified**. |

`advanceHerdForTick` mutation (mortality, ration stamps) not re-read → **not verified**.
