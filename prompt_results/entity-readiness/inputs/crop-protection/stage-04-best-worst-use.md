# Stage 4 — Best and worst use (`crop protection SKUs`)

Under-dosing, same-mode streaks and antagonistic tank mixes degrade resistance/efficacy through a live helper; compliance blocking for pollinator/bee-hazard exposure is opt-in (`strict`), while `standard` prices the exposure and continues.

## Evidence matrix

| Aspect | Source symbol (current) | Evidence class | Status |
|---|---|---|---|
| Under-dose resistance | `resistanceFactorAfterSpray` (application-constraints.ts:1527) | source-verified | present |
| Same-mode streak | same helper, `sameModeStreak` input | source-verified | present |
| Max-rate hard block | `labelRateExceeded` → `LABEL_RATE_EXCEEDED` (field-work.ts:233-248) | source-verified | present |
| Strict label mode | `strict`/`strictLabelMode` hard-blocks pollinator/RUP/wind reasons; `standard` prices exposure (field-work.ts:218, handler :186) | source-verified | gap (F-02) |
| Threshold/resistance refusal | `sprayThresholdBlock` + extreme same-mode refusal | source-verified | present |

## Complete trace

- **Public tool/action:** `spray_field` with optional `labelMode`/`strictLabelMode`.
- **Registration/availability:** shared registry chain.
- **Handler:** `standard` prices pollinator/bee-hazard as a violation + efficacy cut; `strict` hard-blocks before chemical is consumed.
- **Engine mutation:** efficacy and resistance updates at settlement.
- **Scheduler/Night caller:** resistance consumed in agronomy/pests.
- **Persisted state/invariants:** resistance factor persisted; invariants at commit.
- **Observation/alert:** scouting discloses per-mode resistance and violation reasons.
- **Ledger/NAV:** priced violations are charged; no extra posting for a hard block.

## Related findings

F-02 (strict-label mode is opt-in).

## Resolved / now-fixed

Max-rate is hard-blocked in every mode; under-dose/streak resistance is live.

## Evidence class note

All claims **source-verified**; no runtime probe. Back: [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `LABEL_RATE_EXCEEDED`. Open finding(s) carried here: `F-02`. No runtime provider or full suite was run.
