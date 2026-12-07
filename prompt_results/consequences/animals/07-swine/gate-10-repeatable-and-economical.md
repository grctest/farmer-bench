# Gate 10 — Repeatable and economical

Verdict: **Not verifiable** (no probe).

| Trace field | Value |
|---|---|
| Second cycle | sow gestation 114 days (`BREEDING_WINDOWS`, `lat.md/livestock-systems.md:15`); 0-8 sows, cap 100. Structurally repeatable. |
| Farrowing authority | `livestock-breeding.ts#advanceHerdGestation` (:241) is live; `livestock-growth.ts#advanceReproduction` is advisory only (`lat.md/livestock.md:29`). |
| Terminal state | not reached/probed over 365–730 days. |
| Guard paths | over-cap placement priced via condition/mortality; processor capacity refused before head removal; immature/clinical/withdrawal codes fail safely. |
| Economic separation | feed/vet/manure/cleanup postings distinct from pork revenue; full viability not verified. |
| Evidence class | **source-verified** for guards; **not verified** for repeatability/economics. |
