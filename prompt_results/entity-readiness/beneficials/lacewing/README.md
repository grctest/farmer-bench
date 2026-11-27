# Audit pack: Lacewing (`lacewing`)

Source-only individual-entity readiness audit from prompt `beneficial-02-lacewing.md`. All four packs share the engine trace; entity specifics are below.

## Verdict

**Overall: Partially functional.** Technical support: **Partial but core-complete** — identity, price, cap, cash/ledger posting, the live suppression seam into harvested quality, expiry math and invariants are all source-present and reachable; the gaps are the inventory/target gates, observation, and second-season repeatability. Economic result: **not established by runtime** — source arithmetic shows a 0.135 quality uplift at the no-spray floor against a 2,200-cent/acre cost, which is plausibly profitable at typical crop values, but no fixed-seed dispatcher season was probed and no single seed can establish entity profitability. The published scripted-year baseline is committed-artifact/historical evidence for the whole-farm driver only.

## Persona and evidence posture

**Audit posture.** Source-only, no runtime probe. Persona: AI agent running one 365-day `standard`-ruleset season, opening scenario `standard` (`engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`), fixed seed `3`, horizon 365 days, choosing a Lacewing release instead of a chemical spray. No `bun test`, no full `check` chain, no dispatcher probe, no model provider. Runtime behavior is **not re-probed**; committed artifacts are dated evidence only.

**Evidence labels.** `source-verified` = read from current `src/farmbench`; `committed-artifact` = checked-in dated JSON/doc; `runtime-probed` = none in this audit; `historical` = prior reports/CHANGELOG (context only). Every material claim below carries one label.

**Gate legend.** Exposed / Reachable / Executed / Effective / Observable-and-recoverable / Settled-and-durable / Repeatable-and-economical. A stage is fully functional only when all applicable gates pass.


## Entity parameters (source-verified at `beneficials.ts#BENEFICIAL_PROFILES`)

| Field | Value |
|---|---|
| id | `lacewing` |
| name | Green lacewings |
| efficacy | 0.3 |
| costCentsPerAcre | 2200 |
| persistenceDays | 35 |
| targetPestIds | soybean_aphid, corn_rootworm |
| Relevant crops | soybean and corn |
| Crop-relevant pest ids | soybean: soybean_aphid, white_mould, waterhemp; corn: corn_rootworm, gray_leaf_spot, waterhemp |
| Settlement factor (Math.max floor 0.4) | 0.7 |
| Quality at no-spray floor q=0.55 | 0.685 (uplift 0.135) |

## Gate-by-gate index

| Stage document | Verdict |
|---|---|
| [stage-01-identity-and-profile.md](stage-01-identity-and-profile.md) | Fully functional (with Low provenance/schema findings F7 and F9) |
| [stage-02-release-action-and-cost.md](stage-02-release-action-and-cost.md) | Partially functional |
| [stage-03-suppression-math-and-live-seam.md](stage-03-suppression-math-and-live-seam.md) | Fully functional (live seam reaches settlement; only Low doc drift F8) |
| [stage-04-pest-interaction.md](stage-04-pest-interaction.md) | Fully functional (treated vs control delta is derivable from source) |
| [stage-05-expiry-and-repeatability.md](stage-05-expiry-and-repeatability.md) | Partially functional (expiry and floor correct; cap lockout across years) |
| [stage-06-observation-and-alerts.md](stage-06-observation-and-alerts.md) | Partially functional (static catalogue only; active-release state hidden) |
| [stage-07-failure-modes-and-recovery.md](stage-07-failure-modes-and-recovery.md) | Partially functional (most rejections specific; three broken/duplicated paths) |
| [stage-08-profit-invariants-and-repeatability.md](stage-08-profit-invariants-and-repeatability.md) | Partially functional; entity economics not established by runtime |
| [findings-and-fixes.md](findings-and-fixes.md) | 1 Critical, 3 High, 2 Medium, 3 Low |
| [verification.md](verification.md) | symbol/name existence checks and constraints |

## Top findings for this entity

1. **F1 Critical** — expired releases permanently consume the six-release cap (`beneficials.ts#releaseBeneficials`).
2. **F2 High** — no target-pest / crop gate on the primary release tool (`field-work.ts#release_beneficials`).
3. **F3 High** — greenhouse `INCOMPATIBLE_BENEFICIAL` is unregistered and degrades to HARNESS_ERROR (`greenhouse.ts:155`, `tool-codes.ts#TOOL_RESULT_CODES`, `dispatcher.ts:1430`).
4. **F4 High** — no persisted input lot is consumed (`beneficials.ts#releaseBeneficials`).
5. **F5 Medium** — active releases, days remaining and settlement factor are hidden from observation (`observe.ts#buildObservation`, `field-work.ts#scout_field`).

No source, test, catalog, config, `lat.md/` or `plan-prompt/` file was modified by this audit.
