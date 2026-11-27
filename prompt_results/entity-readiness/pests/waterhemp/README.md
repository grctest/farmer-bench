# Audit pack: waterhemp (pest-08-waterhemp.md)

Source-only individual-entity readiness audit. All stages share one engine trace; entity specifics are recorded below.

## Verdict

**Overall: Partially functional.** Technical support: Partial — generic weed pressure, seedbank and resistance machinery are live, but none of them is waterhemp-specific; the profile's 1,800¢ cost / 0.85 efficacy / 0.30 max loss are not charged or settled. Economic result: Not demonstrated (no runtime probe); source shows weed-pass charges of 800/1,400/2,800¢/acre from `WEED_TOOL_ECONOMICS`, not the advertised 1,800¢/acre.

Source-only audit; no runtime probe, no `bun test`, no full check chain, no live provider and no dispatcher probe (no operator authorization). Persona: an AI agent running one fixed-seed 365-day `standard`-ruleset season from the canonical opening scenario. Seed recorded as `3` for documentation only; because no runtime probe was authorized, no result below is `runtime-probed`. Evidence labels: **source-verified** (read from current `src/farmbench` / `lat.md`), **committed-artifact** (checked-in dated test/doc, not proof of today's runtime), **runtime-probed** (none here), **historical** (prior audit/reference material; may preserve IDs but cannot establish current status).

Evidence labels: `source-verified` = current source/doc; `committed-artifact` = dated checked-in evidence; `runtime-probed` = none; `historical` = prior reports. Gate legend: Exposed / Reachable / Executed / Effective / Observable-and-recoverable / Settled-and-durable / Repeatable-and-economical. A stage is fully functional only when all applicable gates pass.

## Entity parameters (source-verified)

| Field | Value |
|---|---|
| waterhemp | weed / corn, corn_early, soybean: 10/35 C, 250 DD, no wetness requirement, 1,800¢/acre, 0.85 efficacy, 0.30 max loss, stages emergence+vegetative+flowering |
| Species hook | advisory only: Listed in `BLOCKING_WEED_SPECIES` (application-constraints.ts:1468) which drives `weedSeedBaseReturn` -> `weedSeedBankEntryAfterControl`; that helper has no production caller (tests only). |
| Live weed path | species-agnostic: `advanceWeedSeedbank` (soil.ts:1134) takes escaped/controlled/coverCrop booleans only; no species id. |

## Stage index

| Stage document | Verdict |
|---|---|
| [stage-01-identity-and-profile.md](stage-01-identity-and-profile.md) | Partially functional |
| [stage-02-pressure-and-infection-model.md](stage-02-pressure-and-infection-model.md) | Partially functional |
| [stage-03-the-advisory-only-trap.md](stage-03-the-advisory-only-trap.md) | Partially functional |
| [stage-04-live-settlement-path.md](stage-04-live-settlement-path.md) | Not functional |
| [stage-05-economic-threshold-and-treatment.md](stage-05-economic-threshold-and-treatment.md) | Partially functional |
| [stage-06-crop-loss-and-quality.md](stage-06-crop-loss-and-quality.md) | Not functional |
| [stage-07-resistance-across-seasons.md](stage-07-resistance-across-seasons.md) | Partially functional |
| [stage-08-beneficial-and-wildlife-interaction.md](stage-08-beneficial-and-wildlife-interaction.md) | Partially functional |
| [stage-09-observation-and-alerts.md](stage-09-observation-and-alerts.md) | Partially functional |
| [stage-10-failure-modes-and-recovery.md](stage-10-failure-modes-and-recovery.md) | Partially functional |
| [stage-11-profit-invariants-and-repeatability.md](stage-11-profit-invariants-and-repeatability.md) | Partially functional |

| [findings-and-fixes.md](findings-and-fixes.md) | PF1, PF10, PF3, PF4, PF5, PF7, PF9 |
| [verification.md](verification.md) | symbol/claim existence, evidence classes, constraints |

## Top findings

1. **PF7 High** — Waterhemp's published 1,800¢/acre cost, 0.85 efficacy and 0.30 max loss never reach settlement; live weed control charges 800/1,400/2,800¢/acre and live seedbank growth is species-agnostic.
2. **PF1 High** — `settledPestProfileId` has no engine writer, so a waterhemp profile cannot be chosen at harvest settlement.
3. **PF5 Medium** — No beneficial organism targets `waterhemp` (BENEFICIAL_PROFILES targets only soybean_aphid, corn_rootworm, gray_leaf_spot); the advertised beneficial-release enabling tool is inoperative for this weed.

No source, test, catalog, config, `lat.md/` or golden artifact was modified by this audit.
