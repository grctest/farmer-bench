# Audit pack: postharvest lines (`wash_pack` / `hydro_cooler` / `forced_air_cooler` / `grader_sizer`)

Source-only individual-entity readiness audit from prompt `processing-06-postharvest-lines.md`. All stages share one engine trace; entity specifics are below.

## Verdict

**Overall: Not functional.** Technical support: **Failed on repeated use** — profiles, build, single-day grading, NAV and status are source-present, but the fourth distinct processing day inside the seven-day window violates the three-key invariant and a partial-capacity repeat duplicates the `${lot.id}-GRADED` lot id; both crash `assertStateInvariants`. Graded lots also bypass the finished-good register and sale gate entirely and have no shelf-life spoilage. Economic result: **Not demonstrated** — no runtime 365-day probe was run; the 10-22% premium is capitalized into lot value at processing rather than settled from a caller-proof register, and no terminal-state or profitability claim is made.

**Audit posture.** Source-only; no runtime probe. Persona: AI agent running one 365-day `standard`-ruleset season, canonical `standard` opening (`engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`), fixed seed `3`, horizon 365 days, building and operating postharvest lines. No `bun test`, full check chain, dispatcher probe or live provider. Runtime behavior is **not re-probed**; no runtime success is claimed.

**Evidence labels.** `source-verified` = read from current `src/farmbench`; `committed-artifact` = checked-in dated test/doc; `runtime-probed` = none in this audit; `historical` = prior reports/CHANGELOG (context only). Every claim below carries one label.

**Gate legend.** Exposed / Reachable / Executed / Effective / Observable-and-recoverable / Settled-and-durable / Repeatable-and-economical. A stage is fully functional only when all applicable gates pass.

## Entity parameters (source-verified at `engine/postharvest.ts#POSTHARVEST_LINES`)

| Line id | Capital | Capacity kg/day | Trim loss | Value premium |
|---|---|---|---|---|
| `wash_pack` | 1,200,000¢ | 4,000 | 3% | 18% |
| `hydro_cooler` | 900,000¢ | 6,000 | 1% | 12% |
| `forced_air_cooler` | 700,000¢ | 5,000 | 1% | 10% |
| `grader_sizer` | 500,000¢ | 8,000 | 4% | 22% |

Distinct caps: `MAX_POSTHARVEST_LINES = 8` (`postharvest.ts:95`) vs `MAX_PROCESSING_LINES = 6` (`value-added-processing.ts:202`). `POSTHARVEST_PROCESSING_WINDOW_DAYS = 7` (`postharvest.ts:98`) is a processed-mass retention window, not a shelf life.

## Gate-by-gate index

| Stage document | Verdict |
|---|---|
| [stage-01-identity-and-line-profile.md](stage-01-identity-and-line-profile.md) | Partially functional |
| [stage-02-build-and-capital.md](stage-02-build-and-capital.md) | Partially functional |
| [stage-03-batch-processing-and-lot-minting.md](stage-03-batch-processing-and-lot-minting.md) | Not functional |
| [stage-04-shelf-life-and-spoilage.md](stage-04-shelf-life-and-spoilage.md) | Not functional |
| [stage-05-sale-gate-and-price-authority.md](stage-05-sale-gate-and-price-authority.md) | Not functional |
| [stage-06-postharvest-interaction.md](stage-06-postharvest-interaction.md) | Partially functional |
| [stage-07-observation-and-alerts.md](stage-07-observation-and-alerts.md) | Partially functional |
| [stage-08-failure-modes-and-recovery.md](stage-08-failure-modes-and-recovery.md) | Not functional |
| [stage-09-profit-invariants-and-repeatability.md](stage-09-profit-invariants-and-repeatability.md) | Not functional |

| [findings-and-fixes.md](findings-and-fixes.md) | 4 High, 2 Medium, 2 Low (plus 2 Critical) |
| [verification.md](verification.md) | symbol/name existence checks, constraints and evidence labels |

## Top findings for this entity

1. **F1 Critical** — Seven-day retention window vs three-key invariant crashes on the fourth processing day.
2. **F2 Critical** — Partial-capacity repeat mints a duplicate `${lot.id}-GRADED` lot id.
3. **F3 High** — No shelf-life spoilage for graded lots; the seven-day constant is not a shelf life.
4. **F4 High** — `finishedGoodPriceCentsPerKg` and `finishedGoodSaleGate` never see graded lots.
5. **F5 High** — `buildPostharvestLine` has no duplicate-build guard.

No source, test, catalog, config, `lat.md/` or `plan-prompt/` file was modified by this audit.
