# Stage 6: Interaction with the enterprise it serves

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days.
Runtime not re-probed; source-verified.

`structureProvidesService` (barns/sheds) and `failedStorageSpoilageFactor`
(linked bins/silos) do not read a fence. The live fence consequences are:

| Link | Symbol | file:line | Evidence |
|---|---|---|---|
| Theft uplift | `THEFT_UPLIFT_BY_ASSET = { fence: 0.35, gate: 0.2 }` | `src/farmbench/engine/farm-security.ts:76-78` | source-verified |
| Exposure factor | `theftExposureFactor` = product of `(1 + uplift*(1-service))`, capped 2x | `farm-security.ts:86-95` | source-verified |
| Consumed by deterrence | `theftDeterrenceFactor` multiplies by `theftExposureFactor` | `farm-security.ts:469-503` | source-verified |
| Realized loss | `theftNight` prices events x deterrence, capped at cash | `src/farmbench/engine/finance/transfers-night.ts#theftNight`; `lat.md/finance-night.md` | source-verified |
| Grazing gate | failed fence blocks pasture assignment | `src/farmbench/engine/housing.ts:588-603` | source-verified |
| Drainage | fence is not a drainage kind, so it does not derate tile drainage | `src/farmbench/engine/infrastructure-service.ts:180-185` | source-verified |

So a failed fence changes persisted livestock/theft settlement, not only a
notice. Stage verdict: **fully functional**.
