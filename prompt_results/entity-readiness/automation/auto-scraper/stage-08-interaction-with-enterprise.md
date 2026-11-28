# Stage 8 — Interaction with the enterprise (`auto_scraper`)

**Stage verdict:** pass with documented guardrails. Evidence class for every row below: source-verified unless stated.

## Evidence matrix

| Claim | Source symbol | Evidence | Status |
| --- | --- | --- | --- |
| control Night is a strict no-op | automation.ts#runNightAutomations guards; automation-effects.ts early returns | source-verified | pass |
| downstream seam: `herd.manureKg` is the persisted housing/manure balance; a stopped scr | automation-effects.ts#autoScraping (lines 250-277) | source-verified | pass |
| second field/farm control available | state-scoped effect predicates | source-verified | pass |

## Complete trace

- **Control:** A control Night with no asset, no power and no enabled rule leaves every `manureKg` unchanged; with the asset bound and powered, the multiply is persisted. [source-verified]
- **Downstream read:** `herd.manureKg` is the persisted housing/manure balance; a stopped scraper leaves the full balance in place for the manure/housing chain. [source-verified]
- **Scoping:** linked assets act only on the linked herd/field; a second herd/field with no release/asset is the control and keeps its state. [source-verified]
- **Failure transparency:** a failed or unpowered asset records a specific execution reason and notice rather than silently claiming service. [source-verified]

## Evidence accounting

- Source-verified: direct reads of `src/farmbench/**` and `lat.md/**` on the current tree.
- Runtime-probed: none (no dispatcher probe authorized).
- Committed-artifact: `CHANGELOG.md` remediation entries are dated context only.
- Historical: prior audit labels were formed only after this source trace; stale claims are listed in `verification.md`.
