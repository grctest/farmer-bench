# Path 5 — Docs match code

**Verdict: CONTRADICTION. Two product-decision seams described as open in the docs are implemented (and disclosed) in source.**

## Intent

`lat.md/design-decisions.md#Evidence over claims:51-57` says "a plausible number is not an implementation" and publication requires executable evidence. The prompt's check 5 requires that a documented product decision not be described as an implemented mechanic in the design docs — and, symmetrically for this audit, that an implemented mechanic not be documented as an unimplemented product decision.

## Conflicting pairs

| Doc claim | Source reality |
|---|---|
| `lat.md/agent-readiness.md#Final remediation pass:35` — "Only items requiring external economic data or product decisions remain open: … perennial years-to-bearing versus the 365-day horizon, and fish price/catalog data. These are documented … rather than implemented with arbitrary constants." | `engine/perennial-blocks.ts:101-136` implements `bearingAgeYears: 1` for strawberry with a registered provisional binding; `engine/animal-enterprises.ts:72-99` resolves the fish price from a registered catalog row (`catalog/provisional.ts:838`). |
| `lat.md/remediation-state.md:27` — "Still requiring external economic data: … perennial years-to-bearing versus the 365-day horizon" | Same as above; the one-year profile is live and disclosed. |
| `lat.md/v6-remediation.md#Fish price catalog authority:21-23` — "The fish price now has one catalog-backed authority, so the engine fallback is never used in a normal run." | **Correct** — matches `fishProvisionalPrice()` source. This doc and `agent-readiness.md:35` contradict each other. |
| `lat.md/crops.md#Orchard and perennial husbandry:75-77` — `PERENNIAL_PROFILES` "publishes … bearing ages" and `get_perennial_status` "reports years-to-bearing and flags blocks whose payback exceeds the 365-day scored horizon" | **Correct** — matches `perennial-blocks.ts` and `observe-alerts.ts:897-911`. The profile-level bearing ages are implemented; only their *sourcing* is provisional. |
| `lat.md/v6-remediation.md#Product-decision boundaries:43-47` — refuge has no planted-acre helper; land-enterprise opportunity is advisory | **Correct** — matches `input-market.ts:1178-1204` and `land-enterprises.ts:655`. |

## Reconciliation

The implementation status is mixed, not simply "open" or "closed":

- **Bearing age:** one disclosed provisional value is implemented and reaches a saleable lot; the multi-year profiles remain unaccelerated. The accurate doc statement is "a provisional one-year profile is published; multi-year bearing still needs sourced trial data".
- **Fish price:** a catalog-backed resolver is implemented; the provisional disclosure remains until a sourced value replaces the placeholder row.
- **Refuge / opportunity:** genuinely advisory, no invented helper — docs and code agree.

No doc in the read set describes a product-decision constant as an *implemented, sourced mechanic*; the error is the reverse direction (documenting an implemented, disclosed seam as entirely absent). That is still a docs-match-code finding because an auditor following `agent-readiness.md#Final remediation pass` would not inspect the code that exists.

## Classification

| Check | Class |
|---|---|
| Documented open seams with no code | refuge / opportunity: guarded |
| Documented open seams with live code | bearing age, fish price: contradicted |
| Plausible value silently invented | absent (both values are disclosed via `PROVISIONAL_REGISTER`) |

**Runtime probe:** not run; reconciliation uses direct source reads and doc text.
