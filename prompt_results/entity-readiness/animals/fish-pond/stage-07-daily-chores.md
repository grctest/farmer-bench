# Stage 7 — Daily chores (`careForFishPond`)

**Verdict: Mostly functional.** Source-verified; runtime not re-probed. Finding FP-02 (no worker binding).

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `CARE_TASK_SPECS.pond` exposed with exact schema | `engine/care.ts:148`, `:181` | source-verified |
| `careForFishPond` charges 500¢ and stamps care | `animal-enterprises.ts:913-940` | source-verified |
| No `workerAvailable` call in handler | `animal-enterprises.ts:913-940` (verified grep) | source-verified |
| Care changes health/trajectory | `animal-enterprises.ts:498-521` (`caredRecently` +3 health) | source-verified |

## Full trace

- **Public tool/schema:** `care_for_fish_pond` (pondId).
- **Registration/availability:** requires stocked pond; no worker-capacity gate (FP-02).
- **Handler:** `careForFishPond` (`:913`) posts 500¢ `feed`/`cash` (`:932`) and stamps `lastCareDay/YearIndex`.
- **Engine mutation:** `caredRecently` → +3 health nightly (`:498-521`).
- **Scheduler/Night:** nightly via `advanceAquacultureNight` (`runTick`).
- **Persisted state/invariants:** care stamps; `state/invariants.ts:104`.
- **Observation/alert:** care-due state in `buildObservation`.
- **Ledger/NAV:** 500¢ once; blocked care recoverable (source-verified).
- **Exact symbols:** `careForFishPond` `animal-enterprises.ts:913`; `CARE_TASK_SPECS.pond` `care.ts:148`.
- **Evidence class:** source-verified; no runtime probe.

## §3 checks

Care live and consequential (pass). Wages charged once (pass). No qualified worker bound (FP-02, Medium). Skipped care recoverable (pass at source).
