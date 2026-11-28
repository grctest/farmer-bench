# Stage 6 — Lifecycle timing (none by design)

**Verdict: Fully functional.** Source-verified; runtime not re-probed. No finding.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| No `SPECIES_GROWTH_CURVES` entry for `guardian_dog` | `engine/livestock-growth.ts:48-133` | source-verified |
| No `BREEDING_WINDOWS` entry | `engine/livestock-breeding.ts:36-40` | source-verified |
| No breeding work order/gestation/litter/weaning action accepted | `tools/livestock/registry-livestock-sales.ts:1403`, `livestock-breeding.ts` | source-verified |

## Full trace

- **Public tool/schema:** no breeding/growth-stage action for this species; buy as working adult.
- **Registration/availability:** no hidden lifecycle state; a breeding attempt is refused with a specific validation code.
- **Handler:** `buyLivestock` creates a working adult; no growth/reproduction mutation path.
- **Engine mutation:** none for reproduction; dog remains working until death/removal.
- **Scheduler/Night:** no gestation/reproduction advancement for this species.
- **Persisted state/invariants:** no litter/lactation fields set; `state/invariants.ts:104`.
- **Observation/alert:** none specific.
- **Ledger/NAV:** no cash post from lifecycle events.
- **Exact symbols:** `SPECIES_GROWTH_CURVES` `livestock-growth.ts:48`; `BREEDING_WINDOWS` `livestock-breeding.ts:36`.
- **Evidence class:** source-verified; no runtime probe.

## §3 checks

Absence is intentional and enforced, not an untested gap (pass). Attempting a lifecycle action returns a specific rejection rather than creating state (pass at source).
