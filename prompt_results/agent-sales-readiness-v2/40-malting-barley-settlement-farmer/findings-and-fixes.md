# Findings and fixes — the malting barley settlement farmer

Severity is relative to the narrow lens of this audit (not whole-farm profitability). Every row is either a source-verified file/symbol caller chain or an artifact-verified reference-year gap; no runtime result is claimed.

## Ranked findings

| ID | Severity | Finding | Evidence |
|---|---|---|---|
| F-01 | MEDIUM | Observation reports 0 premium for grade-only malting lots | observe-views.ts:932-947; specialty-contracts.ts:983-986 |
| F-02 | MEDIUM | No seed-1 artifact proves in-spec vs feed cash delta | scripted.ts:1172-1191 |
| F-03 | MEDIUM | Requested in-spec/out-of-spec probe blocked (EIO) | README Probe note |
| F-04 | LOW | Premium/discount constants defined in `market-sale-paths.ts`, applied at two sites | market-sale-paths.ts:293-294; markets-specialty.ts:1524-1528; logistics.ts:1692-1695 |
| F-05 | INFO | Settlement helper is called only after harvest persistence, not directly at sale | crop-completion.ts:1816-1823; markets-specialty.ts:1423-1468 |
| F-06 | INFO | Caller price args are rejected in both tool paths | markets-specialty.ts:1510-1523 |

## Detailed fixes

### F-01 (MEDIUM) — Malting premium invisible in observation

**Evidence:** `observe-views.ts:932-947` derives programme from `lot.grade === 'malting'` as `malting_barley` but calls `specialtyProgrammePremiumCentsPerBu(lot.programmeId)` with undefined, which returns 0 (`specialty-contracts.ts:983-986`) although settlement pays 150c (`market-sale-paths.ts:293`).

**Fix:** Resolve the malting premium through `MALTING_PREMIUM_CENTS_PER_BU` (or the `malting_barley` terms row) whenever the resolved programme is `malting_barley`.

### F-02 (MEDIUM) — Reference scenario does not settle malting

**Evidence:** `scripted.ts:1172-1191` uses corn and `sell_spot`.

**Fix:** Use an in-spec barley lot with persisted `harvestReport`; call `settle_specialty_contract` and assert the premium cash delta; add an out-of-spec counterfactual.

### F-03 (MEDIUM) — Runtime probe unavailable

**Evidence:** CLI attempts aborted with EIO before any tool call.

**Fix:** Re-run on a clean mount and record both cash deltas.

### F-04 (LOW) — Constants moved and duplicated

**Evidence:** `MALTING_PREMIUM_CENTS_PER_BU`/`MALTING_FEED_DISCOUNT_CENTS_PER_BU` are at `market-sale-paths.ts:293-294`, not `specialty-contracts.ts`; two tools apply them independently.

**Fix:** Introduce one shared `maltingPricePairCents(mark)` helper and call it from both tools.

### F-05 (INFO) — Settlement is indirect

**Evidence:** `maltingBarleyQuality` runs at harvest (`crop-completion.ts:1816`) and the sale reads the persisted report (`markets-specialty.ts:1423-1468`).

**Fix:** No change required; document the indirection so auditors do not expect a direct call at sale time.

### F-06 (INFO) — Caller prices rejected

**Evidence:** `markets-specialty.ts:1510-1523` pushes caller feed/malting prices to `ignoredArgs`.

**Fix:** Keep the rejection and surface it in provider schemas.

---

Back to [README](README.md)
