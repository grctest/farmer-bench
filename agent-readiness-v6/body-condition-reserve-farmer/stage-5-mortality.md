# Stage 5 — Mortality

## Stage verdict: Partially functional

Shortage mortality is computed from live sufficiency and applied on Night with head and value removal; the nominal feed valuation and sale eligibility are live, but no condition-linked revenue follows.

## Scope

Trace shortage mortality from Night sufficiency through head loss, movement records, cash/asset value and sale eligibility; verify timely top-ups avert it.

## Evidence chain

| Gate | Finding | Evidence |
|---|---|---|
| Registry entry + phase | `manage_livestock`, `get_herd_status`, sale tools | source-verified |
| Provider schema/fallback/aliases | herd/head/quantity aliases | source-verified |
| Dispatcher validation | herd prerequisite, phase gating | source-verified |
| Handler | top-ups raise reserves before Night | source-verified |
| Engine | `dailyMortality` (livestock-reserves.ts:194) now has a live caller in `src/farmbench/engine/livestock-tick-helpers.ts:417`; `settleMortality` (live tick helpers) removes head/value and appends death movement | source-verified |
| Night caller | `advanceHerdForTick` (livestock-tick.ts:492) and `updateLivestock` (livestock.ts:168) run the pass; death movement is unconditional when head falls | source-verified |
| Persisted state/invariants | `herd.head`, value, `movements` under `assertLivestock` | source-verified |
| Observation | condition/feed alerts precede the charge; `get_herd_status` shows head | source-verified |
| Ledger/NAV/scoring | head loss reaches `livestockNavValueCents`; sale gates use live herd state | source-verified |

## Positive path

A top-up before the Night pass raises sufficiency, lowers the shortage mortality term and keeps head/value intact.

## Negative/guard path

An empty reserve produces a shortage mortality term, head loss, a death movement and reduced herd NAV; no runtime measurement is claimed.

## Findings

- No new Critical/High defect independently confirmed at this stage. The v4 lead about a dead `dailyMortality` helper is closed in current source (caller at livestock-tick-helpers.ts:417).

Source label: source-verified throughout. No runtime probe was run.
