# Stage 5 — Effect on persisted state (`egg_collector`)

**Gate: pass with Low gap E-F1.**

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
| --- | --- | --- |
| Egg branch executes | `automation-effects.ts#applyAutomationEffect` (516–517) | source-verified |
| `AUTO_EGG_DOZENS_PER_HEAD = 0.08` into a real lot | `#autoEggCollection` (137–206), constant at 39 | source-verified |
| No double production; dated lot id | `#autoEggCollection` (148–167) | source-verified |
| Hard-coded 320¢/dozen value | `#autoEggCollection` (168) | source-verified |

## Complete trace

`autoEggCollection` selects layer herds, builds lot id `AUTO-EGG-<year>-<day>` for per-day idempotency, converts accrued `productUnits` into a saleable `eggs` lot capped at `head * 0.08 * 12` eggs (152–166), and posts a balanced `inventory`/`livestock_sales` ledger entry (169–181). It mutates real `productUnits` and `inventory`, not a notice, and cannot double-produce against the daily lay rate.

**Gap E-F1 [Low]:** `valueCents = Math.round((collected / 12) * 320)` (168) hard-codes 320¢/dozen. Engine-derived (never caller-supplied) but bypasses the catalog/quote price authorities used by manual egg sales. See `findings-and-fixes.md`.

Evidence: source-verified; runtime not probed.

## Renewal (current source, 2026-11-30)

**Stage 5 — Effect on persisted state (`egg_collector`)** is **mostly functional** against current source. Live symbols for this path include `automation-effects.ts#EGG_CENTS_PER_DOZEN/#autoEggCollection`, `species-husbandry.ts#SPECIES_CHORES.collect_eggs`, `runNightAutomations`, `sellAutomationAsset`, `get_power_status`, `postLedgerEntry`, `assertStateInvariants`. Fully functional now: the egg lot value uses the catalog-derived constant, closing E-F1. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
