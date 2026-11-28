# Stage 8 — Profit, invariants and repeatability (`lady_beetle`)

**Stage verdict:** partial — see findings. Evidence class for every row below: source-verified unless stated.

## Evidence matrix

| Claim | Source symbol | Evidence | Status |
| --- | --- | --- | --- |
| cost 1800c/acre posted to crop_protection/cash | beneficials.ts#releaseBeneficials ledger | source-verified | pass |
| yield/grade saved is source-derived, not runtime-probed | agronomy.ts#fieldPestQuality | source-verified | not re-probed |
| second season cap resets (active-only counting) | beneficials.ts#isActiveBeneficialRelease | source-verified | pass |

## Complete trace

- **Cost side:** `max(1, round(acres * 1800))c` posted once to `crop_protection`/`cash`; optional lot decremented by one. [source-verified]
- **Benefit side:** suppression 0.65 feeds `fieldPestQuality` in the agronomy tick; no fixed-seed 365-day harvest run was authorized, so profitability is **not verifiable**. [source-verified]
- **Repeatability:** active-only cap and year-stamped records carry into a second season; `assertStateInvariants` runs each tick. [source-verified]

## Findings on this stage

**B-F1 — [Medium] Published 1,800c price is per acre, not a flat release cost**

**Evidence (source-verified).** `beneficials.ts#BENEFICIAL_PROFILES.lady_beetle.costCentsPerAcre = 1800` and `releaseBeneficials` line 157-160 computes `costCents = Math.max(1, Math.round(field.acres * profile.costCentsPerAcre))`. A 40-acre release posts 72,000c, while the entity description says "1,800c". The engine result carries the authoritative `costCents`.

**Exact fix.** Expose/quote the per-acre basis in the release tool result and any economics readout, and reconcile the entity description to "1,800c per acre"; do not change the engine math.

**Regression — positive.** A 1-acre soybean field posts exactly 1,800c and returns costCents 1800.

**Regression — negative.** A 0-acre or unknown field returns UNKNOWN_FIELD / validation failure and posts no cash or inventory.


## Evidence accounting

- Source-verified: direct reads of current `src/farmbench/engine/beneficials.ts`, `agronomy.ts`, `observe-alerts.ts`, `tools/registry/field-work.ts`, `tick.ts`, `state/invariants.ts` and `lat.md/precision-agronomy.md`.
- Runtime-probed: none (no dispatcher probe authorized).
- Committed-artifact: `CHANGELOG.md` biological-control remediation entry is dated context only.
- Historical: stale "suppression is read-only / live path dead" claim retained in `verification.md` as resolved.
