# Stage 5 - Effect on persisted state

**Verdict: Partially functional.** The camera's own Night effect is honestly
notice-only, and the real deterrence does reach the theft settlement through
`theftDeterrenceFactor`. But that seam reads the asset's mere existence,
condition > 0 and power - not the rule or the Night execution (SC-01) - it does
not scale with condition (SC-04), and the theft base it multiplies is a flat
low-severity loss fired every year (SC-07).

Basis: seed `farmbench` · ruleset `realism_v1` · standard opening (10,000,000¢) ·
horizon 365 days / 1,460 ticks · no runtime probe (not re-probed).

## Evidence matrix

| Element | What the source shows | Evidence class |
|---|---|---|
| Tool/schema | No tool exposes the effect; `AUTOMATION_ASSET_EFFECTS.security_camera = 'notice_only'` is published by `get_automation_status`. | source-verified |
| Registration / availability predicate | `applyAutomationEffect` switch case `security_camera`; `theftNight` runs only for a `theft` event whose `startTick` equals the current Night tick. | source-verified |
| Handler | `src/farmbench/engine/automation-effects.ts#applyAutomationEffect` (camera branch returns the input state plus one note). Deterrence read: `src/farmbench/engine/farm-security.ts#theftDeterrenceFactor`. Settlement: `src/farmbench/engine/finance/transfers-night.ts#theftNight`. | source-verified |
| Engine mutation | Camera effect: none. Theft settlement: `losses` debit / `cash` credit (capped at cash) plus a `postUncoveredObligation` payable for the remainder, each once-keyed. | source-verified |
| Scheduler / Night caller | Scheduler (automation) runs before Finance in the canonical tick order; `createFinanceSystem` calls `theftNight` after leases and patronage. | source-verified |
| Persisted state / invariants | `extendedSystems.automationAssets.assets[].conditionPct`; ledger postings `settlement:theft:<event id>:<year>`; uncovered-obligation key `theft:<event id>:<year>`. | source-verified |
| Observation | `get_security_status` (`theftDeterrenceFactor`, `theftExposureFactor`, camera list), `get_automation_status.security`, `projectInfrastructureView.perimeter`. | source-verified |
| Ledger / NAV settlement | Theft loss reduces cash (or books a payable) by `round(severityLoss × factor)`; the camera's NAV is priced separately from condition (stage 10). | source-verified |
| Exact source symbol | `CAMERA_LOSS_SHARE`, `installedSecurityCameras`, `theftDeterrenceFactor`, `theftExposureFactor`, `theftNight`, `AUTOMATION_SECURITY_MONITORED` | source-verified |
| Evidence class | All rows source-verified; runtime not re-probed. | source-verified |

## Trace

- **Tool / schema.** No agent-visible effect; the published effect class is
  `notice_only` in `AUTOMATION_ASSET_EFFECTS`.
- **Registration / availability.** The theft event is created by the events
  system (before scheduler) on the seeded theft day, at Night, when
  `annual_probability × shock multiplier > 0`. Under standard difficulty that
  is always true, so theft fires every crop year.
- **Handler.** `theftDeterrenceFactor(state)`:
  1. `factor = installedSecurityCameras(state) > 0 ? 0.25 : 1`;
  2. multiply per live control by `1 - coverage × condition/100` (365-day
     persistence, power-gated for lighting/alarm);
  3. multiply 0.9 for a patrol within 7 days;
  4. multiply by `theftExposureFactor` (failed fence +0.35, gate +0.2, capped
     at 2×);
  5. clamp to `[0.05, 1]` and round to three decimals.
- **Engine mutation.** `theftNight` prices a high/medium/low event at
  25,000/10,000/2,500¢, multiplies by the factor, caps the debit at available
  cash and books the uncovered remainder as a payable. `settlement:theft:…`
  makes a replay a no-op.
- **Scheduler / Night caller.** The camera's wear this Night (stage 4) is
  already persisted when Finance reads the factor, so a camera worn to 0 does
  not deter on that Night.
- **Persisted state / invariants.** Condition is the only camera state the
  factor reads; the ledger and the payable are the settlement state.
- **Observation.** The factor is readable before and after, and the security
  card lists each camera's condition and powered flag; the theft loss itself is
  only visible through the ledger/event record (no dedicated notice).
- **Ledger / NAV.** See mutation row.
- **Exact source symbol / evidence.** `farm-security.ts:63, 481-523`,
  `automation-assets.ts:318-325`, `transfers-night.ts:182-257` -
  source-verified.

## Stage checks

| Check | Result |
|---|---|
| Camera branch executes at Night | PASS (when a rule binds it and power is available) |
| Effect mutates inventory/herd/lot/condition/field state, or is honestly notice-only with an indirect seam | PASS for honesty (`notice_only` published); the indirect seam `theftDeterrenceFactor` is real |
| `CAMERA_LOSS_SHARE = 0.25` is the initial input | PASS |
| Multiplied by controls and a fresh patrol, clamped `[0.05, 1]` | PASS, exact order above |
| Deterrence consumes persisted truth rather than caller labels | PASS (reads asset condition and power state) |
| Deterrence requires the camera to have executed its rule | FAIL (SC-01) |
| Deterrence scales with camera condition | FAIL (SC-04): any condition > 0 gives the full 0.25 |
| The theft base is realistic | FAIL (SC-07): low severity, and the event fires every year because `annual_probability` is ignored for theft |

## Findings

- **SC-01 (High):** the deterrence seam ignores rule binding and Night
  execution.
- **SC-04 (Medium):** binary condition gate instead of a condition-scaled
  share.
- **SC-07 (Medium):** theft event ignores `annual_probability` and is priced at
  a flat low severity.
- **SC-08 (Medium):** the resulting economic value (≤1,875¢/yr) cannot carry
  the asset's cost.
