# Parasitic wasp release (`parasitic_wasp`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/beneficial-03-parasitic-wasp.md`
Evidence base: **source-only**; no runtime probe (not authorised). Ruleset `realism_v1`, 365-day horizon, no seed simulated.

## Overall verdict

**Fully functional technically; economic result not established.**

`BENEFICIAL_PROFILES.parasitic_wasp = { targetPestIds: ['corn_rootworm'], efficacy: 0.4, costCentsPerAcre: 2600, persistenceDays: 25 }` (`src/farmbench/engine/beneficials.ts`). At 0.4 it is the strongest of the four profiles, so its suppression floor is exactly `max(0.4, 1-0.4) = 0.6`.

## Stage matrix

| # | Stage | Verdict | Evidence |
|---|---|---|---|
| 1 | Profile and price | Fully functional | profile row; cost consumed at release |
| 2 | Release action and cap | Fully functional | 6-active cap, optional `beneficial:parasitic_wasp` lot, cash charge, ledger posting; duplicate same-day release refused (`field-work.ts:1717-1731`). Lot consumption does not offset the cash charge - see NEW-01 |
| 3 | Suppression math and live seam | Fully functional | `beneficialSuppression` = 0.6 for this release; reaches agronomy/field pest quality |
| 4 | Pest interaction | Fully functional | corn_rootworm target gated by crop compatibility |
| 5 | Expiry and repeatability | Fully functional | 25-day window, winter kill, strongest-release floor |
| 6 | Observation and alerts | Fully functional | active releases disclosed with targets and days remaining |
| 7 | Failure modes | Fully functional | specific non-destructive codes, including `PRECONDITION_FAILED`/`DUPLICATE_RELEASE` |
| 8 | Profit and invariants | Not established | 2,600c/acre vs saved rootworm yield needs a run |

## Findings

No material finding. Note PW-N1: a 0.4-efficacy release yields 0.6 suppression, the highest single-release value available; because suppression uses the strongest release, adding another beneficial cannot improve on it while it is active. PW-N1 re-verified at `beneficials.ts:360-383` (the four efficacy bands are 0.25/0.3/0.35/0.4 at `24-57`).

### NEW-01 - Consuming a beneficial input lot does not offset the per-acre release charge (Low)

- Severity: Low. Evidence class: source-verified.
- Where: `src/farmbench/engine/beneficials.ts#releaseBeneficials` (159-175, 202, 224-233); catalog rows `src/farmbench/catalog/data/products/bee_supply.json:95-109`; band `src/farmbench/catalog/provisional.ts:855-863`.
- Why: when a matching `beneficial:parasitic_wasp` lot exists, the release consumes exactly one unit and still posts the full `acres * costCentsPerAcre` cash charge. The catalog lot is priced at the same band in unit "each" (2,600c), while the release band is documented per acre, so buying the lot and then releasing pays the band twice on one acre and has no inventory gate or discount. The tool result now states `priceBasis: 'per_acre'` and `acres` (`field-work.ts:1751-1752`).
- Fix: either treat a consumed lot as payment for the release (offset the cash charge, keeping the per-acre band as fallback), or drop lot consumption and price the lot in the same per-acre unit as the release. Publish the chosen basis in the tool result.
- Positive regression: one matching lot + 10-acre field -> exactly one pricing authority charges, and the lot is decremented once.
- Negative regression: no lot -> the per-acre cash charge is unchanged; a rejected release still posts no cash and consumes no lot.
- Shared path: the same `releaseBeneficials` serves the greenhouse release (`src/farmbench/tools/registry/greenhouse.ts:192-212`) and the lady-beetle/lacewing reports carry the same defect; one fix must be tested on all callers.

## Enhancement pass

Re-verified against the current tree (no runtime probe; runtime not re-probed). Counts: 1 confirmed (PW-N1), 0 corrected, 0 invalidated, 1 new (NEW-01, Low). The original verdict is unchanged: **Fully functional technically; economic result not established**. The current catalog does contain `beneficial:parasitic_wasp` rows (`bee_supply.json:95-109`), contrary to the prompt's post-remediation caveat that no `beneficial:` product row exists.

Method: [verification.md](verification.md).
