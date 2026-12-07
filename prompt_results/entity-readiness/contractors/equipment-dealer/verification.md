# Verification - equipment dealer

## Method

Source-first audit of the current tree. Verified in this session:

- `src/farmbench/engine/info-network.ts#PUBLISHED_ADVICE_SOURCES`: `equipment_dealer` row (0.65 accuracy, 0.20 bias, 0c, 0-day lag, 0.25 owner-hours, sellsRecommendation true), plus the `AdviceSource` shape and `adviceSource()` lookup.
- `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries` exposes the advice tools (`lat.md/tool-catalog.md`).

## Not verified

- The exact advice-generation draw and its persistence format.
- Any economic outcome (no probe).
