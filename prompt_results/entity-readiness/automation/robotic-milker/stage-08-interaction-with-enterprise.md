# Stage 8 — Interaction with the enterprise it serves

**Verdict: Mostly functional.** Source-verified; runtime not re-probed. Finding RM-02.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Control Night with no asset/power/lactating herd leaves state unchanged | `automation.ts:531-562` | source-verified |
| Downstream read consumes stamp delta: `missedMilkings:0`, `lastMilkDay` | `automation-effects.ts:233`, `livestock-tick.ts:809/:821` | source-verified |
| Failed/unpowered milker disclosed, not silently unserved | `automation.ts:547-562` | source-verified |
| Collect path (not stamp) produces graded milk | `dairy-operations.ts:659-682` | source-verified |

## Full trace

- **Public tool/schema:** `get_automation_status`, `get_herd_status`, `get_observation`.
- **Registration/availability:** control state reachable; requires dairy herd for meaningful effect.
- **Handler:** `autoMilking` stamps herd; control Night emits advisory with no state change.
- **Engine mutation:** stamp consumed by tick; milk produced only by collect path.
- **Scheduler/Night:** nightly via `runTick`.
- **Persisted state/invariants:** herd stamps; `state/invariants.ts:104`.
- **Observation/alert:** advisory/effect notices disclose service state.
- **Ledger/NAV:** no cash from stamp; collect sale posts cash.
- **Exact symbols:** `autoMilking` `automation-effects.ts:215`; `runNightAutomations` `automation.ts`; `milkAndBlock` `dairy-operations.ts:461`.
- **Evidence class:** source-verified; no runtime probe.

## §3 checks

Control Night unchanged (pass). Downstream stamp consumed (pass). No milk mint by stamp (RM-02). Failed milker disclosed (pass).
