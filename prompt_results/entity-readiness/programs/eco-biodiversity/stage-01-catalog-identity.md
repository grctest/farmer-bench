# Stage 1 — Catalog identity (`eco-biodiversity`)

**Bottom line: PASS (source-verified).**

| Gate | Verdict | Evidence |
|---|---|---|
| Exposed | PASS | One row `eco-biodiversity` in `catalog/data/ecosystem-markets/programs.json`; five ecosystem tools are unique registry entries. |
| Reachable | PASS | Catalog lookup by `programId` gates both enrollment tools (`advanced-systems.ts:1550-1554`, `programs.ts:793-799`). |
| Executed | PASS | `ecosystemPracticeEligible` (`ecosystem-markets.ts:89-100`) requires exact `habitat_strip` and a crop in corn/soybean/pumpkin/alfalfa; `ecosystemEnrollmentRecord` throws otherwise (`:137-141`). |
| Effective | PASS | Row supplies 400¢/acre fee, 5-year contract/permanence, 2,200¢/credit, `habitat-acre-year`, `remote_sensing`/`third_party`. |
| Observable | PASS | Enrollment response echoes `record`, `feeCents`, `contractYears`. |
| Settled | PASS | Fee posted to `professional_fees`/`cash` at enrollment. |
| Repeatable | NOT PROBED | — |

**Caller-label rejection.** A request naming `nutrient_management` or `cover_crop` against this program id is thrown at `ecosystem-markets.ts:137-141` and surfaced as `VALIDATION_ERROR`; a non-listed crop is rejected by the same predicate. The catalog row is the authority.

Runtime **not re-probed**; `provenance: estimate/low` makes the price a published estimate.
