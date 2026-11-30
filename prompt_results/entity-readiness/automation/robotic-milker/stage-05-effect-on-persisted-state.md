# Stage 5 — Effect on persisted state (robotic milker, rerun3)

Verified current: `autoMilking` stamps `missedMilkings:0`/`lastMilkDay`/`lastMilkYear` and emits a note explicitly stating it mints no milk lot; milk flows through the gated collect path. Verdict: mostly functional (RM-02).

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Stamp-only effect | `automation-effects.ts#autoMilking` (`:215-247`) | source-verified | RM-02 |
| No milk lot minted | `AUTOMATION_MILKING_DONE` note text; no inventory write | source-verified | pass |
| Gated collect authority | `dairy-operations.ts#milkAndBlock` | source-verified | pass |
| Stamp consumed downstream | `livestock-tick.ts#advanceHerdForTick` reads `missedMilkings` | source-verified | pass |

## Full trace

- **Tool/action:** Night rule execution; collect tool for actual milk.
- **Handler:** writes only the milking-clock stamp on dairy herds.
- **Ledger/NAV:** no milk cash from the automation itself; collect posts sale value.
- **Observation:** stamp note states hands still required for cups/cleaning.

## Findings / now-fixed

- RM-02 (Medium): document the stamp-only seam honestly; do not claim direct milk production.
- Now-fixed: no misleading milk mint from the 18,000,000¢ asset.

## Renewal (current source, 2026-11-30)

**Stage 5 — Effect on persisted state (robotic milker, rerun3)** is **mostly functional** against current source. Live symbols for this path include `AUTOMATION_RULE_KINDS`, `set_automation`, `runNightAutomations`, `assetForRule`, `useAutomationAsset`, `automation-effects.ts#autoMilking`, `dairy-operations.ts#milkAndBlock`, `buildObservation`, `postLedgerEntry`, `assertStateInvariants`. Mostly functional: RM-02 leaves the milker as a stamped milking clock, not a milk-producing effect. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
