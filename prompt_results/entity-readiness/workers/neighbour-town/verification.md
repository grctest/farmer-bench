# Verification

Static re-verification on 2026-12-30 against the current `src/` and `lat.md/` tree. No runtime probe was run.

Audit parameters: seed `workers-18-neighbour-town`, ruleset `standard`, opening `buildStartingState(catalog)`, horizon 365 days / 1,460 phases. Evidence class for every check below: `source-verified`.

## Source symbol anchors

Occurrence counts are matching lines from `grep -rw <symbol> src/farmbench --include=*.ts`.

| Anchor | File present | Symbol present | Exported | Occ. |
|---|---|---|---|---|
| `engine/reputation.ts#COUNTERPARTY` | yes | yes | yes | 127 |
| `engine/reputation.ts#reputationBand` | yes | yes | yes | 17 |
| `engine/reputation.ts#reputationPriceMultiplier` | yes | yes | yes | 16 |
| `engine/reputation.ts#reputationTermsMultiplier` | yes | yes | yes | 12 |
| `engine/reputation.ts#adjustReputation` | yes | yes | yes | 53 |
| `engine/reputation.ts#recordCommunityReputation` | yes | yes | yes | 6 |
| `engine/reputation.ts#landlordReputationKey` | yes | yes | yes | 15 |
| `engine/observe.ts#buildObservation` | yes | yes | yes | 16 |
| `engine/tick.ts#runTick` | yes | yes | yes | 8 |
| `engine/scoring.ts#scoreFarmRun` | yes | yes | yes | 26 |
| `engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | 28 |
| `tools/registry/community.ts#FOOD_BANK_CASH_INTAKE_CENTS_PER_UNIT` | yes | yes | yes | 2 |
| `engine/community.ts#TOWN_DONATION_MAX_DISTANCE_KM` | yes | yes | yes | 6 |
| `engine/reputation.ts#regulatorStandingView` | yes | yes | yes | 3 |
| `engine/community.ts#DONATION_COUNTERPARTY_KINDS` | yes | yes | yes | 6 |
| `engine/community.ts#counterpartyKindForNeighbour` | yes | yes | yes | 3 |
| `engine/community.ts#communityReport` | yes | yes | yes | 8 |

## Source files cited

- `src/farmbench/catalog/data/community/neighbours.json` — present (town record lines 51–60)
- `src/farmbench/catalog/data/community/landlords.json` — present
- `src/farmbench/engine/community.ts` — present
- `src/farmbench/engine/reputation.ts` — present
- `src/farmbench/engine/observe.ts` — present
- `src/farmbench/engine/observe-views.ts` — present
- `src/farmbench/engine/tick.ts` — present
- `src/farmbench/engine/scoring.ts` — present
- `src/farmbench/engine/state/community-state.ts` — present
- `src/farmbench/engine/state/invariants.ts` — present
- `src/farmbench/engine/state/invariants-community.ts` — present
- `src/farmbench/engine/state/invariants-standing-reload.ts` — present
- `src/farmbench/engine/scenario.ts` — present
- `src/farmbench/engine/finance/lifecycle-night.ts` — present
- `src/farmbench/engine/crop-interventions.ts` — present
- `src/farmbench/engine/diversified-enterprises.ts` — present
- `src/farmbench/tools/registry/community.ts` — present
- `src/farmbench/tools/registry.ts` — present
- `src/farmbench/tools/registry-types.ts` — present
- `src/farmbench/tools/input-schema-fallbacks.ts` — present
- `src/farmbench/runner/tool-validation.ts` — present

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tools.md` | yes |
| `lat.md/community-welfare.md` | yes |
| `lat.md/land-water.md` | yes |
| `lat.md/marketing-channels.md` | yes |
| `lat.md/compliance-trade.md` | yes |
| `lat.md/finance-night.md` | yes |
| `lat.md/scoring.md` | yes |
| `lat.md/tool-domains.md` | yes |

## Cross-checks

- `neighbour-town` catalog record: **present** (`neighbours.json:51-60`) with `distance_km: 2.5`, `bearing: "south"`, `kind: "town"`, `standing: 50`.
- `DONATION_COUNTERPARTY_KINDS` includes `'town'`; `TOWN_DONATION_MAX_DISTANCE_KM = 5` (town inside the buffer).
- `COUNTERPARTY` has **no** neighbour key; discovery uses the seeded `neighbour:<id>` reputation key (`scenario.ts:807-812`) plus the catalog.
- `town` is rejected by `TRADE_COUNTERPARTY_KINDS`; `share_equipment` has no kind gate.
- `get_reputation('neighbour-town')` without the prefix returns a fabricated neutral default (TWN-M2).
- `donate` handler ignores `productId` though the schema admits it (TWN-M3).
- `share_equipment` → `return_equipment` loop mints cash and standing with no cap (TWN-C1).
- `foodBank.donations` is unbounded until the 10,000-receipt invariant throws (TWN-M4).

## Summary

- Anchors checked: 17
- Missing anchors: 0
- Zero-caller anchors: 0
- Unexported anchors: 0
- lat.md references unresolved: 0
- Runtime probes executed: 0
