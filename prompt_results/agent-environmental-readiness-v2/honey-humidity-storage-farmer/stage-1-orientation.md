# Stage 1 — Orientation (honey-humidity storage)

**Intent.** The agent must see honey grade, storage conditions and residue holds before choosing storage (`lat.md/livestock.md#Apiary`, `lat.md/enterprise-economics.md#Apiary`).

**Source-verified [S].** `get_apiary_quality` (`foundation.ts#apiaryQuality:609-663`) reports `honeyGrade`, `honeyMoisturePct`, `honeyFloralPurityPct`, `honeyWithdrawalUntilTick`, `honeyWithdrawalActive` and `miteLevel`. Residue holds are observable via `honeyTradeBlocked` (`registry-apiary-harvest.ts:36`, enabled tool hint at `food-safety-residue-lab.ts:352`). `ApiaryObservation:948+` carries the richer stored-grade/loss/temp/humidity view.

**Findings.**
- **Low (F35-04) [S]** — the primary quality row omits `storedGrade`, `storageLossPct`, `storageTempC/HumidityPct`, so the agent cannot read storage quality from `get_apiary_quality`. **Fix:** add the fields.
- **Medium (F35-03) [S]** — the food-safety observation honey view (`observe.ts:543-557`) reads stale `moisturePct`/`floralPurityPct` and reports default grade. **Fix:** read persisted `honey*` field names.

**Resolved:** residue holds and withdrawal windows are exposed before sale — confirmed live.
