# Verification - potato late blight

## Method

- Source-only audit. Evidence setup: seed 42, `realism_v1` (`src/farmbench/engine/run-config.ts:241`), standard diversified farm, 365-day horizon.
- Docs: non-test Markdown directly under `lat.md/`, `README.md`, `CHANGELOG.md`. No `plans/` or `deferred/` status.
- No full test suite, check chain, dispatcher probe or live model provider. Runtime **not re-probed**.
- Claims are labelled source-verified, committed-artifact, runtime-probed or historical. None are runtime-probed.

## Independent re-derivation of prior ids

| Prior id | Re-derived | Current status |
|---|---|---|
| PB-1 | Yes: `potatoBlightPressure` (`crop-quality.ts:63-102`) still ignores the profile | Open (Medium) |
| PB-2 | Yes: `pests.ts:435` `grain_fill` | Open (Low) |
| PB-3 | Yes: `crop-completion-harvest.ts:1242-1250` disease value factor 1 | Open (Low) |
| PB-4 | Yes: `observe-views.ts:4426` no catalog | Open (Medium; raised from Low because the potato threshold is 6.6x off) |
| PB-5 | Yes: `field-work-advisory.ts:109-112` | Open (Low) |
| NEW-01 | Yes: `agronomy.ts:1539-1542` replaces `cropQuality` | Open (Low) |

## New in this pass

- PB-6 (treatment-cost mismatch), PB-7 (dew invisible to the cure model), PB-8 (window vs stage cut-off), PB-9 (daily quality band exceeds max loss), PB-10 (outlet matrix advisory).

## Prompt premises re-checked

- "First-match potato infection path precedes PVY/blackleg": confirmed by insertion order (`pests.ts:422` vs `:442`, `:457`) and `profileForCropState`'s strict-greater tie-break (`pests.ts:555`).
- "pestLossBand has no production caller": stale; it is consumed by `pestSettlementEconomics` (`pests.ts:730`).

## Environment limitations

None. No EIO was observed.

## Not checked

- No fixed-seed run: profitability, terminal state and multi-season repetition are unverified.
- Dispatcher schema parity is asserted from registry source only.
