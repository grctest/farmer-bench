# Stage 6 - Live path versus advisory

**Verdict: Fully functional.**
**Evidence class: source-verified.** No runtime probe was performed.

## Question

Is `advanceManureStorageNight` live, and are the documented guardrail helpers actually called rather than only re-exported?

## Evidence matrix

| Trace item | Evidence |
|---|---|
| Night path | `advanceManureStorageNight` is called from `src/farmbench/engine/finance-system.ts:198` inside the finance Night composer, which `runTick` runs every Night phase (`src/farmbench/engine/tick.ts:33-50`). |
| `manureReconciliation` | Called by the Night fill (`manure-storage.ts:567`), `daysToFull` (`:713`), `manureAlerts` (`:1214`) and the status tool (`registry/manure-storage.ts:135`). |
| `manureStorageSafe` | Called by `manureAlerts` (`:1199`) and by the spread-path freeboard check (`registry/manure.ts:623`). |
| `daysToFull` | Called by the status tool (`registry/manure-storage.ts:151`) and observation storage rows (`observe.ts:3246-3251`). |
| `mmpCadenceView` | Called by the status tool, `manureAlerts` and observation (`observe.ts:3238`). |
| Prompt guardrail claim | The prompt says `waste-system.ts#manureStorageSafe` and `manure-storage.ts#manureReconciliation` "appear to have no production callers"; current source contradicts that - both have live callers (see rows above). This is a prompt premise, not a source defect. |
| Exact symbols | `advanceManureStorageNight`, `manureReconciliation`, `manureStorageSafe`, `daysToFull`, `mmpCadenceView`. |

## Trace

1. Night: finance-system calls the storage advance; it fills, fines, cures and reconciles.
2. Reads: status and observation call the reconciliation/freeboard/cadence helpers.
3. Spread: the application path reads the freeboard helper.

## What holds

- No named helper is document-only; each has a production caller.
- The live path runs inside the canonical tick, not a side channel.

## Gaps

None.
