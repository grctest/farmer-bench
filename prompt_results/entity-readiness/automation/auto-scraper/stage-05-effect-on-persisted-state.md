# Stage 5 — Effect on persisted state (`auto_scraper`)

**Stage verdict:** pass with documented guardrails. Evidence class for every row below: source-verified unless stated.

## Evidence matrix

| Claim | Source symbol | Evidence | Status |
| --- | --- | --- | --- |
| Effect: autoScraping multiplies each targeted herd's persisted `manureKg` by 0.6 (`Math.max(0, man | automation-effects.ts#autoScraping (lines 250-277) | source-verified | pass |
| Effect notes are bounded and idempotent | automation.ts#applyAssetEffect / automation-effects.ts | source-verified | pass |
| notice-only kinds are honest | automation-effects.ts camera/generator branches | n/a | n/a |

## Complete trace

- **Effect:** autoScraping multiplies each targeted herd's persisted `manureKg` by 0.6 (`Math.max(0, manure * 0.6)`). [source-verified]
- **Symbol:** automation-effects.ts#autoScraping (lines 250-277); note code `AUTOMATION_SCRAPING_DONE`. [source-verified]
- **Persisted delta:** `herd.manureKg` is the persisted housing/manure balance; a stopped scraper leaves the full balance in place for the manure/housing chain. [source-verified]
- **Settlement:** any posted ledger entry derives cash from `accountBalanceCents`; no caller price or quantity enters the effect. [source-verified]
- **Work gate:** the effect refuses to run when its target seam is absent (no feed / no pivot / no wet lot / no layers) and either idles or emits a no-op note. [source-verified]

## Evidence accounting

- Source-verified: direct reads of `src/farmbench/**` and `lat.md/**` on the current tree.
- Runtime-probed: none (no dispatcher probe authorized).
- Committed-artifact: `CHANGELOG.md` remediation entries are dated context only.
- Historical: prior audit labels were formed only after this source trace; stale claims are listed in `verification.md`.
