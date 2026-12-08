# Verification

## What was verified

- Every helper named by the lens exists and has a live caller (expiry predicate, dating primitives, imagery alerts, enabling tools).
- Pre-expiry imagery and advice warnings both use a 2-day window.
- Expired imagery is refused at the prescription mutation boundary.

## What was not verified

- No fixed-seed 365-day dispatcher probe was run (not authorized; `bash` deliberately not used for this audit). Runtime behaviour is **not re-probed**.
- No `bun test`, check chain, model provider or lat CLI was run.

## rg queries used

```bash
rg -n "imageryAlerts|offsetInfoDays|addInfoDays|infoNotExpired" src/farmbench
rg -n "requestConsultation|advanceConsultationNight|consultationAlerts|imageryAlerts|adviceAlerts" src/farmbench
```

## Evidence summary

| Symbol | Class | Location |
|---|---|---|
| `infoNotExpired` | source-verified | `engine/info-state.ts:324` |
| `addInfoDays` / `offsetInfoDays` | source-verified | `engine/info-state.ts:307`, `:335` |
| `imageryAlerts` | source-verified | `engine/imagery.ts:364` |
| `adviceAlerts` | source-verified | `engine/info-state.ts:268` |
| observation merge | source-verified | `engine/observe-views.ts:3406`, `:3412` |
| `order_imagery` | source-verified | `tools/registry/imagery.ts:26` |

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime marked not re-probed.

## Enhancement pass

### Re-verified from current source

- F05-01: `adviceAlerts` has only two callers, `info-advice.ts:406` and `:763`; `observe-views.ts:3406`/`:3412` spread imagery/consultation alerts only.
- F05-02: `imageryExpiry` (`imagery.ts:87-92`) still falls back to `orderedYearIndex`.
- F05-03: `ImageryAlert` (`imagery.ts:349-356`), the redundant filter (`:368`) and expired-`low` severity (`:376`) are unchanged.
- Dating primitives: `infoDate` (`info-state.ts:296-304`), `addInfoDays` (`:307-316`), `compareInfoDates` (`:319-321`), `infoNotExpired` (`:324-332`), `offsetInfoDays` (`:335-343`); `offsetInfoDays`' only caller is `info-advice.ts:611`.
- Expiry consumers: `info-sensors.ts:161`, `info-subscriptions.ts:128`, `consultation.ts:1146`, `market-advice.ts:221`, `machinery.ts:1006`, `observe-alerts.ts:2666`, `imagery.ts:97`, `info-advice.ts:222`.
- Enabling tools: `order_imagery` (`tools/registry/imagery.ts:26`), refusal at `imagery.ts:274-283`.

### Count correction

`findings-and-fixes.md` listed "Low: 3" for F05-02, F05-03 and a note folded into F05-03. The folded note is not a separate finding, so the original tally is 1 Medium + 2 Low.

### New finding

- NEW-01 (Medium): year-end imagery orders store `validUntilDay < orderedDay` after the year wrap (`imagery.ts:195-206`) and are rejected by `assertImageryState` (`invariants-extra.ts:1695`) through the dispatcher's invariant check (`dispatcher.ts:1518-1534`).

### Grep/read queries used in this pass

- `adviceAlerts` over `src/farmbench`
- `validUntilYearIndex|validUntilDay` over `src/farmbench`
- `infoNotExpired` over `src/farmbench`
- `offsetInfoDays` over `src/farmbench`
- `interface AlertObservation|type AlertObservation` over `src/farmbench`
- Direct reads of `engine/info-state.ts`, `engine/imagery.ts`, `engine/observe-views.ts:3370-3429`, `runner/observability.ts`, `tools/registry/imagery.ts`, `engine/state/invariants-extra.ts:1670-1710`, `runner/dispatcher.ts:1470-1549`.

### What could not be re-verified

- The fixed-seed 365-day season evidence: no dispatcher probe authorized; runtime not re-probed.
- Whether the advice alert in the observation changes a season decision - requires runtime.

### Evidence classes

Original findings and NEW-01: source-verified. No committed-artifact, runtime-probed or historical claims were added.
