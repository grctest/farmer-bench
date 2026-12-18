# Stage 8 — Profit, invariants and repeatability

**Verdict: not verifiable** from a source-only audit. Technical support is source-verified; economic viability and a fixed-seed 365-day profit/repeat proof are not established, and source arithmetic actively contradicts the advertised payback sizing (WLD-G2).

Evidence basis: **source-verified** (mechanics and arithmetic) / **not re-probed** (no runtime).

## Complete trace

| Trace item | Exact source detail | Class |
|---|---|---|
| Cash / ledger | Scout and install each post balanced `crop_protection` debit / `cash` credit entries; `finance.cashCents` recomputed via `accountBalanceCents(ledger,'cash')` (`wildlife.ts:715–746`, `registry/wildlife.ts:94–115`) | source-verified |
| Receivables / NAV | No wildlife receivable; control spend reduces cash; no asset minted for an installed control; harvested lot enters normal sale/settlement path | source-verified |
| Invariants | `runTick` runs `assertSummaryInvariants` every tick and `assertStateInvariants` on the validate cadence (`tick.ts:109–118`); no wildlife-specific invariant exists, but bounds are enforced at handlers | source-verified |
| Persistence across tick | `field.wildlife` seam is part of `FarmState`; no tick/Night code prunes controls or observations; `controlEfficacy` uses absolute year/day so survives year rollover | source-verified |
| Second-season mechanics | `wildlifePressure` phase includes `clock.yearIndex` → fresh seasonal draw each year; controls decay/expire via `#controlEfficacy`; observations age out via 30-day filter — the *mechanics* repeat | source-verified |
| Damage-to-lot | `wildlifeFieldFactor` → `fieldPestQuality` → `pestQuality` → `cumulativeQuality` (`phenology.ts:816`) → `biologicalYield` (`crop-completion-harvest.ts:676–678`) → lot | source-verified (path) |
| Economic reconciliation (source arithmetic) | Guard `preventableLossCentsPerAcre = 100000 × 0.18 × efficacy` (e.g. 12,600¢/ac for netting at 0.70). Real goose loss: per vulnerable day `pressure × 0.03 × remaining` (~0.009 at pressure 0.3), folded into `seasonQualityIndex` with corn pest sensitivity 0.15 → ~0.1–0.4% of crop value, not 18%. Guard overstates avoided loss by roughly two orders of magnitude. | source-verified arithmetic |
| Profit / viability | Not established: no runtime run, no paired treated-vs-untreated lot comparison, no second-season seed replay | not re-probed |
| Scoring | NAV includes cash and lot value; goose control spend is a real cash cost; no double count found | source-verified |

## Evidence matrix

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | N/A (outcome stage) | — | — |
| Reachable | N/A | — | — |
| Executed | Ledger postings and lot settlement live at source | source-verified | pass |
| Effective | Cash decreases; lot quality carries damage | source-verified (path) | pass |
| Observable/recoverable | Status/observation report cost and factor | source-verified | partial — WLD-G1 |
| Settled/durable | Balanced postings, unique ids, invariant hub, seam persistence | source-verified | pass |
| Repeatable/economical | Mechanics repeat (source), but profit/repeat not proven and payback mispriced | source-verified / not re-probed | fail for economics |

## Findings specific to this stage

- **WLD-G2 (High)** — payback guard prices the 0.18 aggregate cap instead of the per-day damage path; a "payback-enforced" install can be approved with no real economic payback. Established by source arithmetic; the exact lot delta is not runtime-probed.
- **WLD-G3 (Medium, evidence limitation)** — no paired fixed-seed treated-vs-untreated lot proof and no second-season replay. Runtime tests are explicitly forbidden in this audit, so economic viability and terminal-state reachability remain **not verifiable**. A regression design is specified in `findings-and-fixes.md` for a future authorized run.

**Separate conclusions, as required:**
- **Technical support:** substantially present — seeded pressure, threshold, damage, controls, observation, ledger and persistence are all wired.
- **Economic viability:** not established; source arithmetic suggests goose control is *not* profitable under the current sizing, so no profitability claim is made. Neither generic reference profitability nor a single seed (none probed) establishes entity profitability.
