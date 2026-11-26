# Audit pack: Freezing line (`freezing`)

Source-only individual-entity readiness audit from prompt `processing-04-freezing-line.md`. All stages share one engine trace; entity specifics are below.

## Verdict

**Overall: Partially functional.** Technical support: **Partial** — the build, batch, shelf-life, engine-priced sale, NAV and observation loop is source-present and reachable for `freezing`, but duplicate build/batch guards are absent, `sell_direct` keys its lien check on product instead of lot, and secondary outlets omit the spoilage check. Economic result: **Not demonstrated** — no runtime 365-day probe was run; the 1,500¢/kg register is a gross base at `sell_direct`, and raw-lot supply/value, labour, energy and capital payback are not proven for this line by a source-only audit. Committed unit tests are dated evidence, not proof of today's source.

**Audit posture.** Source-only; no runtime probe. Persona: AI agent running one 365-day `standard`-ruleset season, canonical `standard` opening (`engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`), fixed seed `3`, horizon 365 days, building and operating this one line. No `bun test`, full check chain, dispatcher probe or live provider. Runtime behavior is **not re-probed**; no runtime success is claimed.

**Evidence labels.** `source-verified` = read from current `src/farmbench`; `committed-artifact` = checked-in dated test/doc; `runtime-probed` = none in this audit; `historical` = prior reports/CHANGELOG (context only). Every claim below carries one label.

**Gate legend.** Exposed / Reachable / Executed / Effective / Observable-and-recoverable / Settled-and-durable / Repeatable-and-economical. A stage is fully functional only when all applicable gates pass.

## Entity parameters (source-verified at `engine/value-added-processing.ts#PROCESSING_LINES`)

| Field | Value |
|---|---|
| id | `freezing` |
| label | Freezing |
| capitalCents | 5,600,000 |
| capacityKgPerDay (raw) | 300 |
| labourMinutesPerKg / energyCentsPerKg | published in profile row |
| yieldRatio | 0.97 |
| finished output kg/day at full capacity | 291 (integer, source-derived) |
| shelfLifeDays | 180 |
| grade | `frozen` |
| inputProductId / aliases | `produce` |
| salePriceCentsPerKg | 1,500 |

## Gate-by-gate index

| Stage document | Verdict |
|---|---|
| [stage-01-identity-and-line-profile.md](stage-01-identity-and-line-profile.md) | Fully functional |
| [stage-02-build-and-capital.md](stage-02-build-and-capital.md) | Partially functional |
| [stage-03-batch-processing-and-lot-minting.md](stage-03-batch-processing-and-lot-minting.md) | Partially functional |
| [stage-04-shelf-life-and-spoilage.md](stage-04-shelf-life-and-spoilage.md) | Partially functional |
| [stage-05-sale-gate-and-price-authority.md](stage-05-sale-gate-and-price-authority.md) | Partially functional |
| [stage-06-postharvest-interaction.md](stage-06-postharvest-interaction.md) | Partially functional |
| [stage-07-observation-and-alerts.md](stage-07-observation-and-alerts.md) | Partially functional |
| [stage-08-failure-modes-and-recovery.md](stage-08-failure-modes-and-recovery.md) | Partially functional |
| [stage-09-profit-invariants-and-repeatability.md](stage-09-profit-invariants-and-repeatability.md) | Partially functional |

| [findings-and-fixes.md](findings-and-fixes.md) | 2 High, 4 Medium, 3 Low |
| [verification.md](verification.md) | symbol/name existence checks, constraints and evidence labels |

## Top findings for this entity

1. **F1 High** — Repeat build has no idempotence guard; a second `freezing` line mints a second NAV-bearing structure.
2. **F2 High** — `sell_direct` lien guard checks the product id, not the lot id, so a pledged finished lot can settle without release.
3. **F3 Medium** — `processValueAddedBatch` has no duplicate-batch guard.
4. **F4 Medium** — `get_value_added_status` does not publish the line profile.
5. **F5 Medium** — Shelf-life spoilage changes NAV lot value with no ledger write-down.

No source, test, catalog, config, `lat.md/` or `plan-prompt/` file was modified by this audit.
