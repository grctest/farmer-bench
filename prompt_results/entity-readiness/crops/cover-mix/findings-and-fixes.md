# Findings and fixes — Cover mix (cover_mix)

Severity scale: Critical (core-loop blocker, state corruption, harness crash, money mint); High (advertised capability dead, materially misleading, economically exploitable, major compliance gap); Medium (partial mechanic, hidden state, material agent friction); Low (localized schema/doc/helper drift).

## CM-01 — No live caller found for the 5,000c/ac soil-service credit (High)

**Evidence:** `catalog/data/crops/cover_mix.json:51` publishes `soil_service_credit_cents_ac: 5000`; the schema admits it (`schemas.ts:246-249`). Searches of engine and tool sources found the catalog field but no settlement/posting helper that reads it into `postLedgerEntry` or inventory. The advertised economic loop is therefore catalog text without a live cash/NAV producer. Source-verified absence of a caller.

**Exact fix:** Add an engine helper (e.g. `src/farmbench/engine/ecosystem-markets.ts#postCoverCropServiceCredit`) called from `terminateIntercrop` completion in `src/farmbench/engine/crop-operations.ts` that posts exactly once per field-year through `src/farmbench/engine/ledger.ts#postLedgerEntry` using the catalog `soil_service_credit_cents_ac`.

**Positive regression scenario:** Terminating a cover_mix field posts one 5,000c/ac debit to cash and credit to other_income, visible in NAV.

**Negative regression scenario:** Terminating the same field twice in one year, or calling from a non-cover crop, posts nothing.

## CM-02 — Grazing seam is domain-gated behind livestock (Medium)

**Evidence:** `tools/registry/intercropping.ts:49-84` sets `available: (state) => state.livestock.length > 0` and `prerequisite: 'livestock'` for `graze_cover_crop`; the cover-mix persona explicitly does not run livestock. The seam is real but unreachable for the stated persona without buying a herd; `terminate_intercrop` remains available. Source-verified.

**Exact fix:** Either add a `grazeWithoutLivestock` capacity input (custom grazing contractor) in `src/farmbench/tools/registry/intercropping.ts`, or document that the cover-mix-only persona must use `terminate_intercrop`.

**Positive regression scenario:** A no-livestock farm can graze a cover stand via a hired contractor seam and still receive manure effects.

**Negative regression scenario:** A no-livestock farm invoking `graze_cover_crop` still returns ENABLING_TOOL_REQUIRED / prerequisite failure.

## CM-03 — Soil-temperature gate is 4 C while the GDD base is 0 C (Low)

**Evidence:** `catalog/data/crops/cover_mix.json:4-9` publishes base_c 0, but `timing-curves.ts#PLANTING_SLOPES` cover_mix entry (`:134-141`) uses minSoilTempC 4. The prompt says the establishment gate is 0 C. Both are live but the prompt's claim is stale; no conflict in source because GDD base and seedbed gate are separate authorities.

**Exact fix:** Correct the individual-entity prompt to state a 0 C GDD base and a 4 C seedbed gate, or align `PLANTING_SLOPES.cover_mix.minSoilTempC` to 0 if the intended gate is the GDD base.

**Positive regression scenario:** Planting on a 3 C seedbed is refused while GDD accrual still uses a 0 C base.

**Negative regression scenario:** Changing the gate does not alter the null yield/base-price economics.
