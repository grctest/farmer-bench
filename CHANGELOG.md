# Changelog

## Unreleased

- Rebalanced the canonical opening economics so the published reference year is modestly profitable on seeds 1-3: the household draw is covered by published-cap custom-work income in the scripted driver, the opening lease and fleet are carried at recalibrated bases, the opening ground is a fertile limed loam, and the driver no longer pays to repair machines that are still in service.
- Priced previously cosmetic environmental quality into NAV: structure condition, soil N/P/K/compaction/stone, neighbour standing and stored honey grade now carry auditable signed adjustments, with optional fields defaulting to neutral so absent state cannot crash scoring.
- Added careful-vs-neglect environmental lifecycle drivers, a paired scenario, and per-lens NAV counterfactuals proving each mechanic changes the score; added a published profitability floor to the reference-year gate.
- Golden/reference artifacts regenerated via the sanctioned scripts; Comparability: standard-ruleset NAV now includes the environmental-quality adjustment and scoring policy advances to v2, so prior NAV baselines are not directly comparable.
- Fixed veterinary fee postings to derive cash from the freshly posted ledger, so pregnancy checks, vet visits and assisted births no longer fail the next tick's cash invariant.
- Added actionable work-order recovery alerts for machine-breakdown and weather pauses.
- Expanded the agent-facing prompt with work-order activation, breakdown recovery, planting window, frost, reflection and round-budget guidance.
- Made grain sales in the scripted driver dry and deliver lots before `sell_spot`, so harvested crops settle instead of being rejected.
- Gave machinery a stable full-condition value basis so repairs and resale no longer compound NAV from low-condition values.
- Computed harvest biological yield from potential and the season quality index rather than a drifting daily accumulator.
- Fixed run bundles under current Bun by materializing bounded bytes and excluding `run.lock` from archives.
- Removed dead tool placeholder branches, stale fallback keys and stale test expectations.
- Capped harvest nutrient export by the available soil pool, fixed portable-bundle bytes and run.lock archive exclusion, and corrected header incompatibility to fail at order creation.
- Implemented the agent-readiness-v2 remediation pass: uncapped insurance claims, caller-seeded negotiated prices, invalid HTA/force-majeure contract state, the water-date invariant crash, the scripted grain sale, `processHarvestLot` lot minting, root-storage unit mismatches, per-tick amendment-N inflation, zero-rent Night crashes, domain-rejection result codes, and NAV buckets for automation/sensor/water-right capital.
- Wired reachability seams across apiary, dairy, sheep, swine, forage, perennial, specialty-grain, co-op, lease/tenant, certification, ecosystem and value-added enterprises; added `sell_forage`, `relicense_seed`, and strategy driver IDs.
- Added regression suites under `tests/unit/agent-readiness-*`; regenerated tool schemas, API manifest, golden shard hashes and reference-year baseline.
- Closed the remaining locally implementable agent-readiness findings: forage work-order settlement, settled-value direct sales, state-derived IP identity gates and non-crop loss derivation, root-crop disease/observability, cow/crew/solo/aquaculture reachability, two-enterprise/diversified/custom-hire seams, and precision/value-added/regenerative/perennial dead seams. Added `sell_forage`, `relicense_seed`, `rest_until_fit`, `advance_one_day`, fish-pond tools, `get_contractor_market`, `sample_lot`, `file_acreage_report` and `sell_bulk_lot`.
- Restored the canonical agronomy-before-livestock tick order while keeping aquaculture additive; moved shared morale helpers to a dependency-free module to break an import cycle.
- Remaining findings require external economic data (profitability floors, fixed-cost/yield calibration, fish price/catalog data) or a product decision (perennial bearing horizon); they are documented rather than implemented.
- Implemented the v3 findings pass: adult-purchase birth dates, integer-quantity lots, farm-plan revisions, engine-derived auction fees, bin-entry validation, unique notice ids, winterisation settlement, spray residue and label gates, VRI/ET/frost/protected-crop wiring, state-derived FSA/tax/lender reads, program-document closure, crew/lease/fuel/conservation fixes, and the value-added lifecycle chain. Added regression suites under `tests/unit/v3-*`.

Comparability: standard-ruleset state hashes change intentionally because opening machinery resale now reflects condition; the 365-day no-op golden shards and reference-year baseline were regenerated and verified.
