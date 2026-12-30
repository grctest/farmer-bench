# The lime-capable spreader (FarmBench individual-entity audit)

Source re-derivation of `prompts/plan-prompt/equipment-24-lime-capable-spreader.md`
against the current tree on **2026-12-29**. No source, test, catalog, config or
`lat.md/` file was modified. No fixed-seed dispatcher probe was executed.

## Overall verdict

**Partially functional** — the catalog identity, acquisition, configuration, fuel,
wear, service, repair, lay-up, resale/auction and ledger/scoring chain are wired
end to end in current source, but the spreader-specific agronomy is only
partially consequential:

- the 400 kg hopper is a stamped/reported figure, not a per-pass tonnage cap
  (`LIME_HOPPER_CAPACITY_KG`), and no refill cycle exists;
- stale-lime and pH-sufficiency warnings do not gate booking (only the pH ceiling
  does);
- the worn-spreader rate penalty is caller-claimed rather than derived from the
  spreader's persisted condition, and the spreader's own condition does not slow
  a lime pass;
- a lime order cannot bind an unconfigured spreader through its own
  `attachmentId` argument, so binding depends on pre-configured fleet state.

### Technical support vs. economic viability

- **Technical support:** Partially supported (source-verified). 11 of 13 stage
  paths are source-wired; two stages carry material gaps (hopper/refill and
  spreader-condition authority).
- **Economic viability:** **Not verified** — no fixed-seed 365-day run was
  probed. Only source-derived unit arithmetic is reported (`verification.md`).

## Evidence classes used

- `source-verified` — read from current `src/` and `lat.md/`.
- `source-derived arithmetic` — closed-form arithmetic on published constants
  (may prove a cost or impossibility; never proves a dispatcher path succeeds).
- `runtime-probed` — **none** in this pass.
- `committed-artifact` / `historical` — only used to locate probes, never to
  establish current status.

## Report contents

- [01-identity-catalog-discovery.md](01-identity-catalog-discovery.md)
- [02-acquisition-cash-lease-lead-used.md](02-acquisition-cash-lease-lead-used.md)
- [03-factory-option-compatibility.md](03-factory-option-compatibility.md)
- [04-field-conditions.md](04-field-conditions.md)
- [05-settings-calibration.md](05-settings-calibration.md)
- [06-operation-capacity-refuel.md](06-operation-capacity-refuel.md)
- [07-wear-service-breakdown.md](07-wear-service-breakdown.md)
- [08-repair-parts.md](08-repair-parts.md)
- [09-winter-layup-cold-start.md](09-winter-layup-cold-start.md)
- [10-crop-enterprise-interaction.md](10-crop-enterprise-interaction.md)
- [11-resale-auction-nav.md](11-resale-auction-nav.md)
- [12-failure-modes-recovery.md](12-failure-modes-recovery.md)
- [13-profit-invariants-repeatability.md](13-profit-invariants-repeatability.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Persona / evidence record

- Seed (planned probe): `farmbench-spreader-2026` (not executed).
- Ruleset: default (`runConfig` realism defaults).
- Opening scenario: standard 365-day crop farm with a lime-acidic field, owned
  75 hp+ tractor, 7-day acquisition lead, `lime_capable_spreader` owned or leased.
- Horizon: 365 days / four phases a day.

## Findings at a glance

| ID | Severity | Summary |
|---|---|---|
| F01 | High | Worn-spreader rate penalty is caller-claimed, not derived from persisted condition |
| F02 | High | 400 kg hopper is a weight stamp, not a per-pass tonnage cap; no refill cycle |
| F03 | Medium | Stale-lime / pH sufficiency are advisory, not booking gates |
| F04 | Medium | Lime activation cannot bind an unconfigured spreader via `attachmentId` |
| F05 | Medium | Spreader condition does not slow a lime pass (only till/weed scale rate) |
| F06 | Low | `LIME_SUFFICIENCY_PH_MIN` / in-band lime can lower pH toward 6.8 |
