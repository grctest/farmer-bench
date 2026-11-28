# Stage 8 — Interaction with the enterprise it serves

**Verdict: Mostly functional.** Source-verified; runtime not re-probed. Finding AF-04.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Control Night with no asset/power/input leaves state unchanged | `automation.ts:531-562` (advisory/power-unavailable) | source-verified |
| Downstream read consumes persisted delta: inventory −2 kg/head vs herd reserve +2 kg/head | `automation-effects.ts:66` (`autoFeed`) | source-verified |
| Failed/unpowered feeder does not silently leave enterprise unserved | `automation.ts:547-562` notice + advisory | source-verified |
| Unbound feeder scope spreads draw | `automation-effects.ts:61` | source-verified |

## Full trace

- **Public tool/schema:** `get_automation_status`, `get_herd_status`, `get_inventory`.
- **Registration/availability:** control state reachable; no hidden asset requirement.
- **Handler:** `autoFeed` draws from real inventory and credits herd reserve; control Night with no asset emits advisory, no state change.
- **Engine mutation:** paired inventory/herd reserve delta.
- **Scheduler/Night:** nightly via `runTick`.
- **Persisted state/invariants:** inventory/reserve; `state/invariants.ts:104`.
- **Observation/alert:** advisory/effect notices disclose why not served.
- **Ledger/NAV:** inventory value shift once; no cash mint.
- **Exact symbols:** `autoFeed` `automation-effects.ts:66`; `scopedHerds` `:54`; `runNightAutomations` `automation.ts`.
- **Evidence class:** source-verified; no runtime probe.

## §3 checks

Control Night unchanged (pass at source). Downstream delta real (pass). Unbound scope friction (AF-04). Failed feeder disclosed, not silent (pass).
