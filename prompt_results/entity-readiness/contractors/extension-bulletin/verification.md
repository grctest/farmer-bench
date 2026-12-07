# Verification - extension bulletin

## Method

Source-first audit of the current tree. Verified in this session:

- `src/farmbench/engine/info-network.ts#PUBLISHED_ADVICE_SOURCES`: `extension_bulletin` row (0.78 accuracy, 0.02 bias, 0c, 3-day lag, 0.25 owner-hours, sellsRecommendation false).
- Advice is exposed through `src/farmbench/tools/registry/info-advice.ts`.

## Not verified

- The exact persistence and expiry of bulletin advice.
- Any economic outcome (no probe).
