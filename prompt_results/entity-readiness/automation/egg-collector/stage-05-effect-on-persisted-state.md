# Stage 5 — Effect on persisted state (`egg_collector`)

**Stage verdict:** partial — see findings. Evidence class for every row below: source-verified unless stated.

## Evidence matrix

| Claim | Source symbol | Evidence | Status |
| --- | --- | --- | --- |
| Effect: autoEggCollection takes `min(floor(productUnits), floor(head * AUTO_EGG_DOZENS_PER_HEAD *  | automation-effects.ts#autoEggCollection (lines 137-206) | source-verified | pass |
| Effect notes are bounded and idempotent | automation.ts#applyAssetEffect / automation-effects.ts | source-verified | pass |
| notice-only kinds are honest | automation-effects.ts camera/generator branches | n/a | n/a |

## Complete trace

- **Effect:** autoEggCollection takes `min(floor(productUnits), floor(head * AUTO_EGG_DOZENS_PER_HEAD * 12))` eggs per layer herd into a dated `AUTO-EGG-<year>-<day>` grade-A lot; the take is bounded by tick-accrued units so it cannot mint eggs above the lay rate. [source-verified]
- **Symbol:** automation-effects.ts#autoEggCollection (lines 137-206); note code `AUTOMATION_EGGS_COLLECTED`. [source-verified]
- **Persisted delta:** `inventory` gains the egg lot and `livestock[].productUnits` falls; inventory/livestock_sales ledger posts the lot value at collection. [source-verified]
- **Settlement:** any posted ledger entry derives cash from `accountBalanceCents`; no caller price or quantity enters the effect. [source-verified]
- **Work gate:** the effect refuses to run when its target seam is absent (no feed / no pivot / no wet lot / no layers) and either idles or emits a no-op note. [source-verified]

## Findings on this stage

**E-F1 — [Low] Egg lot value uses a hard-coded 320c/dozen rather than a quoted price authority**

**Evidence (source-verified).** `automation-effects.ts#autoEggCollection` line 168 computes `valueCents = Math.round((collected / 12) * 320)`. The figure is engine-derived (never caller-supplied) but bypasses the catalog/quote price authorities used by manual egg sales.

**Exact fix.** Route the lot value through the same catalog egg price authority used by the manual collect/sale path, keeping 320c/dozen only as the published provisional fallback.

**Regression — positive.** A collected lot is valued from the catalog quote and the ledger balances match the sale quote.

**Regression — negative.** Removing the catalog row falls back to the published provisional 320c/dozen and still posts a balanced ledger entry.


## Evidence accounting

- Source-verified: direct reads of `src/farmbench/**` and `lat.md/**` on the current tree.
- Runtime-probed: none (no dispatcher probe authorized).
- Committed-artifact: `CHANGELOG.md` remediation entries are dated context only.
- Historical: prior audit labels were formed only after this source trace; stale claims are listed in `verification.md`.
