# Gate 3 — Progressive and bounded

Verdict: **Pass** for pasture/parasite clamps.

| Trace field | Value |
|---|---|
| Handler | `grazing.ts#grazePaddock` (:243), `#restPaddockGrowth` (:322). |
| Engine mutation | parasite `min(1, load + 0.05*days)` (:299-302); rest decays `load * 0.95^days` (:361-364). |
| Bounds | `parasiteLoad` clamped to 0..1; residual floored at 2 cm (:282-285); overgraze only when an actual take leaves residual < 8 cm (:288); ceiling multiplied by 0.9 per overgraze (:289-291). |
| Recovery | extra rest days recover the ceiling at 2%/day toward max (`recoverForageCeilingKgHa`:97-110, `CEILING_RECOVERY_PER_REST_DAY`:89). |
| Copper clamp | `COPPER_DOSING_PER_HEAD_CAP` 100, `MAX_COPPER_DOSE_STAMPS` 16 (:111-113). |
| Evidence class | **source-verified**. |
