# The beet defoliator + lifter set — FarmBench individual-entity audit

Audit of `prompts/plan-prompt/equipment-30-beet-defoliator-lifter.md`, re-derived from the current source tree on 2026-12-29. Scope is the single machine `beet_defoliator_lifter` and only the systems lifting directly depends on (200 hp tractor, operator/crew, sugar-beet field, work order, weather, fuel, clamp, co-op buyer, resale/auction).

## Verdict

**Functional — all eight flagged findings are enforced in source and covered by
regression tests** (implementation pass 2027-01-01; see the Implementation status
section of [findings-and-fixes.md](findings-and-fixes.md)).

- Sugar beet is now a hard co-op-contract crop: the harvest order is refused
  `NO_CONTRACT` without an open buyer contract, and an unsigned lot is refused
  `NO_CONTRACT` at settlement (BEET-01).
- The lifting-window acquisition guard compares the arrival ordinal against the
  year-adjusted crop window, so a season-2 purchase is accepted and only a late
  arrival is refused (BEET-03).
- The planting-window guard applies only to planting-capability equipment, so a
  beet harvester can be bought through the harvest season (BEET-04).
- A full root clamp blocks the lift with a `CLAMP_FULL` requeue and a
  `build_root_storage` enabling tool (BEET-02).
- A used purchase stamps a resale basis aligned with the price paid instead of
  destroying ~half the NAV on the buy tick (BEET-05, shared
  `usedMarketFullConditionBasisCents` authority).
- Sugar-beet recovery hints name registered, usable tools
  (`sign_marketing_contract`, `manage_storage`/`sell_spot`) (BEET-07).
- The dead auction depreciation literals are gone and the live appraisal is the
  single authority (BEET-06).
- Defoliation is documented as folded into the lift, with
  `SUGAR_BEET_LIFTER_BREAKAGE_PCT` as its published consequence (BEET-08).

The original audit evidence below is kept intact. Runtime evidence for this pass:
the targeted entity-readiness suite
(`tests/unit/entity-readiness/equipment-beet-defoliator-lifter.test.ts`, 31 tests)
passes against the fixed source.

### Fixed assumptions for the audit

| Item | Value |
|---|---|
| Seed | `1` (used only for reference geometry; no probe run) |
| Ruleset | `standard` (default `SPATIAL_DEFAULTS` grid/zones per `lat.md/crops.md`) |
| Opening scenario | `buildStartingState(catalog)` default farm, 365-day season, 4 phases/day |
| Horizon | 365 days (1,460 ticks); second-season repeatability checked statically at `yearIndex = 1` |

## Evidence summary

| Check | Result |
|---|---|
| Source symbol anchors resolved | 52 / 52 |
| Cited source files present | 45 / 45 |
| Cited `lat.md` paths/anchors resolved | 15 / 15 |
| Zero-caller symbols (legacy/dead) | 3 (`AUCTION_AGE_DEPRECIATION_PER_YEAR`, `AUCTION_MIN_AGE_FACTOR`, `AUCTION_HOURS_SCALE`) |
| Fixed-seed dispatcher probe | not run (no operator authorization) |
| Runtime evidence class | none (`runtime-probed` never claimed) |
| Committed tests read | none relied on (beet-lifter-specific suite not located) |

## Evidence classes used

- `source-verified` — read directly from the current tree in this pass.
- `committed-artifact` — not used (no entity test file for this machine was found).
- `historical` — carried only from the prompt's own post-remediation notes (e.g. the BEET-01/BEET-02 caveats).
- `runtime-probed` — **not used**; no live run was performed.

## Findings at a glance

| Id | Severity | One-line | Stage |
|---|---|---|---|
| BEET-01 | High | Sugar beet is not a hard co-op-contract gate; unsigned lots settle at 0.8× spot fallback | 10, 12 |
| BEET-03 | High | `liftingWindowRefusal` compares an absolute ordinal to a same-year window end — refuses every acquisition at `yearIndex ≥ 1` | 02, 13 |
| BEET-04 | High | `latePlantingWindowVerdict` mis-applies to the sugar-beet lifter, blocking new purchases after ~run day 29 | 02, 12 |
| BEET-02 | Medium | Full-clamp preflight is bushel-only; a full clamp does not block lifting a root lot | 06, 10, 12 |
| BEET-05 | Medium | Used purchase stamps `resaleValueCents` ≈ 2.22 M¢ against a 4.46 M¢ price — ~2.24 M¢ NAV destroyed at purchase | 02, 11 |
| BEET-08 | Medium | The defoliator half of the set is unmodelled: no defoliation order/setting, only a 6% lifter-breakage proxy | 05, 10 |
| BEET-07 | Medium | Clamp alerts point at `deliver_to_coop`, which refuses every non-bushel (t) sugar-beet lot; `noContractRefusal` names the non-existent `sign_forward_contract` | 10, 12 |
| BEET-06 | Low | Auction 4 %/yr / 0.4-floor / 4,000 h literals are dead; live appraisal uses 5 %/yr | 11 |

Full detail, fixes and regression scenarios: [findings-and-fixes.md](findings-and-fixes.md).

## Report contents

- [verification.md](verification.md) — anchor, file and doc verification
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact fixes
- [01-identity-catalog-discovery.md](01-identity-catalog-discovery.md)
- [02-acquisition-lease-lead.md](02-acquisition-lease-lead.md)
- [03-work-enabled-compatibility.md](03-work-enabled-compatibility.md)
- [04-field-conditions.md](04-field-conditions.md)
- [05-settings-calibration.md](05-settings-calibration.md)
- [06-operation-capacity-refuel.md](06-operation-capacity-refuel.md)
- [07-wear-service-breakdown.md](07-wear-service-breakdown.md)
- [08-repair-parts.md](08-repair-parts.md)
- [09-winter-layup-cold-start.md](09-winter-layup-cold-start.md)
- [10-enterprise-interaction.md](10-enterprise-interaction.md)
- [11-resale-auction-nav.md](11-resale-auction-nav.md)
- [12-failure-modes-recovery.md](12-failure-modes-recovery.md)
- [13-profit-invariants-repeatability.md](13-profit-invariants-repeatability.md)

## Method

- Read all non-test `lat.md/` docs plus root `README.md`/`CHANGELOG.md` first; treat `tool-catalog.md`, `tool-plumbing.md`, `tools.md` as the current implementation map.
- Re-derived behaviour from `TOOL_REGISTRY` → `providerVisibleTools` / `exportToolSchemas` → `availableToolsForState` → `validateToolArgs` / `normalizeToolArgKeys` → `invokeTool` → handler → engine → scheduler/Night → observation → ledger/scoring → invariants.
- For each named helper the callers were enumerated; a helper with no live caller is flagged as not implemented, not as a loop.
- No source, tests, catalogs, configuration or `lat.md/` files were modified.
