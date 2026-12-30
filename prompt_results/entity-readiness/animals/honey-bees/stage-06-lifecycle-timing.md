# Stage 6 — Lifecycle and seasonal timing

**Verdict: Partially functional.**

Evidence class: `source-verified` only.

## Evidence matrix

| Gate | Evidence | Source symbol | Class |
|---|---|---|---|
| Exposed | `splitGate` result published through `ApiaryObservation.splitReady/splitBlockers` and `get_apiary_quality`; `deriveWinterRisk` published in observation and quality | `engine/apiary-gates.ts#splitGate`, `engine/bees.ts#deriveWinterRisk` | source-verified |
| Reachable | `manage_bees action=split` requires a live queenright colony, an unreserved colony, a `colony-split` lot and full `splitGate` readiness | `manageBeesSplit` | source-verified |
| Executed | `splitGate` blockers: not queenright; population < 10,000; health < 50; inside treatment withdrawal; syrup < 5 kg; inside prior split recovery; day > 365 − 25 (late-season) | `apiary-gates.ts#splitGate` | source-verified |
| Executed | Split halves population, honey, syrup, deficit and value; daughter is created `queenless` with its own record and id from the monotonic high-water; both share `lastSplitTick = tick + 25*4` recovery | `manageBeesSplit` | source-verified |
| Executed | Seasonal clock: nectar days 60–240 (`nectar_season_start_day`/`end_day`); treatment window 42 days; withdrawal 14 days (total 56); requeen recovery 25 days | `catalog/data/apiary/apiary.json` | source-verified |
| Executed | Winter loss: at day 365 night, per-colony `winterLossFraction` (30% base + feed/mite/queenless penalties) rolled with the seeded `apiary` stream; survivors keep `winterLossAppliedYearIndex = yearIndex`, losers removed and written off | `calibrated-livestock.ts#winterLossFraction`, `engine/bees.ts#createApiarySystem` | source-verified |
| Effective | `deriveWinterRisk` reacts to persisted feed/deficit/mite/survivor state, so the agent can pre-feed before winter; `splitGate` is shared by guidance and handler | `engine/bees.ts#deriveWinterRisk` | source-verified |
| Observable | `apiaryAlerts` raises split-ready, feed-ETA, withdrawal, queenless and dearth alerts; `apiaryBloomActive` is exposed as `inBloom` | `engine/bees.ts#apiaryAlerts` | source-verified |
| Settled | Winter loss posts a losses/apiary write-off (sum of `valueCents`); split posts veterinary/inventory; winter feed expenses post once | `createApiarySystem`, `manageBeesSplit` | source-verified |
| Horizon | A 365-day year can hold establish (any day) → treat (42d + 14d withdrawal) → harvest (evening) → winter loss (day 365 night) → split (needs 25 days before day 340). All windows fit inside 365 days | source-derived | source-verified |
| Repeatable | `winterLossAppliedYearIndex` is compared against the new `yearIndex`, so a second season re-arms the winter draw; high-water keeps ids monotonic across the boundary | `engine/bees.ts#createApiarySystem` | source-verified |

## Findings

- **F-07 (Low):** `splitGate` has no early-season lower bound — only the late-season (`day > 340`) side is gated. "Too early" is enforced only indirectly (no bloom/feed/syrup). This matches the prompt's "too early leaves colonies without bloom and feed" scenario rather than being a defect, but an explicit earliest day would make the gate symmetrical.
- **F-06 (Low):** partner doc anchor lives in `invariants-livestock.ts` not `invariants.ts`.
- Winter loss, split recovery and requeen recovery are 25–35% / 25 days / 25 days as advertised; the 365-day horizon can complete a full cycle.
