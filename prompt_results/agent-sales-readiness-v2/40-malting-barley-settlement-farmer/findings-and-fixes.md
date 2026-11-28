# Findings and fixes — the malting barley settlement farmer (re-run)

Severity is relative to the spec-driven pricing lens. Evidence labels: **source-verified**, **runtime-probed** (seed-1 `farmbench play`), **committed-artifact** (`scripted-year-baseline.json` / `scripted.ts`). The prior "advisory quality/settlement" and EIO claims are resolved or demoted to notes.

## Ranked findings (3 open)

| ID | Severity | Finding | Evidence |
|---|---|---|---|
| F-01 | MEDIUM | Observation reports 0 premium for grade-only malting lots | source-verified: `observe-views.ts:943-958`, `specialty-contracts.ts:983-987` |
| F-02 | MEDIUM | No committed in-spec vs feed cash-delta scenario | committed-artifact: `scripted.ts:1172-1191` sells corn via `sell_spot` |
| F-03 | LOW | Premium/discount constants applied at two independent sites | source-verified: `market-sale-paths.ts:293-294`; `markets-specialty.ts:1526-1528`; `logistics.ts:1692-1695` |

## Detailed fixes

### F-01 (MEDIUM) — Malting premium invisible in observation
`observe-views.ts:955-957` calls `specialtyProgrammePremiumCentsPerBu(lot.programmeId)` with `undefined` for a grade-only malting lot, which returns 0 (`specialty-contracts.ts:983-987`). **Fix:** resolve the premium through `MALTING_PREMIUM_CENTS_PER_BU` or the `malting_barley` terms row whenever the resolved programme is `malting_barley`.

### F-02 (MEDIUM) — No reference-year cash-delta evidence
**Fix:** use an in-spec barley lot with a persisted `harvestReport`, call `settle_specialty_contract`, assert the 150c premium cash delta, and add an out-of-spec counterfactual asserting the 40c discount.

### F-03 (LOW) — Duplicated price rule
**Fix:** add `maltingPricePairCents(markCents, passedSpec)` in `market-sale-paths.ts` and call it from both `markets-specialty.ts` and `logistics.ts`.

## Resolved / notes (not open findings)

- **"Quality/settlement advisory-only" suspicion — RESOLVED, source-verified:** `maltingBarleyQuality` live at `crop-completion.ts:1816`; `maltingBarleySettlementCents` live at `markets-specialty.ts:1541` and `logistics.ts:1690`; `maltingContractClaimStatus` live at `markets-specialty.ts:1454`.
- **Caller prices rejected — WORKING AS INTENDED, source-verified:** `markets-specialty.ts:1510-1523` puts caller feed/malting prices in `ignoredArgs`.
- **Prior F-03 (EIO probe blocked) — RESOLVED, runtime-probed:** seed-1 play works; `get_specialty_terms` returns `malting_barley` and `get_malting_n_guidance` is reachable. Full two-lot cash comparison is a scenario gap (F-02), not a runtime block.

Back to [README](README.md)
