# Step 4 — Split over-broad specs

Where one spec covers several distinct behaviors, propose focused leaf sections with one code reference each.

## Source-verified observation

`lat.md/tests/unit-engine.md` already uses two levels of granularity: 513 `##` leaves plus `###` children for multi-behavior leaves. Examples:

- `lat.md/tests/unit-engine.md:1547-1557` splits `## Work order recovery alerts` into `### Machine breakdown names its recovery tools` and `### Proposed orders name activation`; `tests/unit/engine/work-order-recovery-alerts.test.ts` carries two matching `@lat:` refs.
- `lat.md/tests/unit-engine.md:1559-1571` splits `## Livestock fee postings keep cash consistent with the ledger` into pregnancy-check/vet-visit/assisted-birth children; `tests/unit/engine/livestock-husbandry-cash.test.ts:45,60,82` reference each child.

The sampled spec bodies are one-sentence "Verifies …" overviews plus a `Covers … with N tests.` line; they do not bundle multiple unrelated behaviours under a single assertion claim. No evidence was found of an over-broad enforced leaf that needs splitting.

## Proposal F3 — split only if enforcement is enabled

If F1 (frontmatter) is applied and `lat check` surfaces shared leaves, split at the `###` boundary already present in the spec rather than inventing new prose. For example, if a future test group adds a third distinct alert path under `## Work order recovery alerts`, add a sibling `### <behavior>` with its own one-sentence overview and one `@lat:` ref at the covering test. Do not weaken or delete the parent overview.

## Verdict on this step

No split is required by current source. This step is recorded as a completed check with a conditional rule for future changes.
