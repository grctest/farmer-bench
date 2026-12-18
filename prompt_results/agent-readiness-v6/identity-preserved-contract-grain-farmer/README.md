# Audit index — identity-preserved / malting-barley contract grain farmer

**Verdict: Partially functional.**
- **Technical support:** Partially functional. The identity-preserved/malting contract tree is registered, reachable and settles through `settle_specialty_contract` with state-derived identity gates, real lot consumption and a single cash/crop-sales posting. Six defects remain (sale-outlet identity parity, specialty delivery-miss consequences, dead deadline helper, refuge attestation, cleanout evidence seam, sample persistence).
- **Economics: Not verifiable.** No fixed-seed dispatcher probe was run (operator forbade test commands), and no committed persona-specific 365-day profit artifact exists. Source arithmetic confirms the premium mechanics exist (150 c/bu malting premium, 40 c/bu failed-lot discount) but cannot prove net persona profitability above seed/N/isolation/cleanout/compliance/storage/delivery costs. Seed 1 or generic reference profitability is not evidence for this persona.

**Run context recorded in every artifact:** `seed` = not re-probed (source-only); `rulesetId` = not re-probed; opening scenario id = not re-probed; `horizon` = 365 days (4 phases/day, 1,460 ticks). No `runtime-probed` claim is made anywhere in this report.

**Evidence classes:** `source-verified` = derived from current source/docs; `committed-artifact` = generated JSON/manifest read but not executed; `historical` = prior-audit lead supplied in the prompt; `runtime-probed` = none.

## Stage documents

| Stage | File | Stage verdict |
|---|---|---|
| 1. Orientation | [01-orientation.md](01-orientation.md) | Fully functional |
| 2. Contracting | [02-contracting.md](02-contracting.md) | Fully functional |
| 3. Seed | [03-seed.md](03-seed.md) | Partially functional |
| 4. Production | [04-production.md](04-production.md) | Fully functional |
| 5. Harvest and identity | [05-harvest-identity.md](05-harvest-identity.md) | Partially functional |
| 6. Settlement | [06-settlement.md](06-settlement.md) | Partially functional |
| 7. Profit | [07-profit.md](07-profit.md) | Not verifiable (economics) / functional (technical) |

## Cross-cutting

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact file/symbol fixes and positive/negative regression scenarios.
- [verification.md](verification.md) — evidence matrix, searches performed, boundary checks, and resolved-since-prior-audit status.

## Findings summary

| Severity | Count | IDs |
|---|---|---|
| Critical | 0 | — |
| High | 1 | F25-02 |
| Medium | 4 | F25-01, F25-03, F25-04, F25-05 |
| Low | 1 | F25-06 |

## Resolved since prior audit

- **F25-01 (deadline gap), resolved core:** `namedDeadlines` (`src/farmbench/engine/observe-alerts.ts:655-672`) now scans `signedSpecialtyContractsFor(state).contracts` and emits `specialty:delivery:<id>` with `enablingTool: 'settle_specialty_contract'` (source-verified). The narrower lead — `specialtyContractDeadlines` in `src/farmbench/tools/registry/markets-specialty.ts:98-122` having no caller — is confirmed still open and remains Medium (F25-01), as the prompt's current notes indicate. See [verification.md](verification.md#resolved-since-prior-audit).
