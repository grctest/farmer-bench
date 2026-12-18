# Heat-milk cold-chain farmer - environmental readiness audit

Re-audit of prompt 26,
`prompts/environmental-prompts/26-heat-milk-cold-chain-farmer.md`.

Lens: ambient heat warming bulk tanks, forcing milk dumps and cutting saleable
milk and quality. Fixed seed, 365 days, public tools.

Evidence labels: **source-verified**, **committed-artifact**,
**runtime-probed**, **historical**. **No runtime probe was run in this
re-audit**: no tests, no full check chain and no 365-day season were executed.
Everything below is static reading of `lat.md`, `README.md`, `src/` and the
committed reference artifact.

## Documents

| Stage | Document |
|---|---|
| 1 - Orientation | [01-orientation.md](01-orientation.md) |
| 2 - Tank warming | [02-tank-warming.md](02-tank-warming.md) |
| 3 - Dump decisions | [03-dump-decisions.md](03-dump-decisions.md) |
| 4 - Quality | [04-quality.md](04-quality.md) |
| 5 - Mitigation | [05-mitigation.md](05-mitigation.md) |
| 6 - Settlement | [06-settlement.md](06-settlement.md) |
| 7 - Profit | [07-profit.md](07-profit.md) |
| - | [findings-and-fixes.md](findings-and-fixes.md) |

## Verdict

The cold chain is live and consequential: ambient heat warms the persisted
tank, the cooler is a paid mitigation, and warm milk is blocked, dumped and
priced. The loss accounting around a cooler failure is not trustworthy yet:
the night-emergency path still fabricates and multiplies the dump loss and
wipes every dairy herd's milk, the on-call reserve is notice-only, no action
can end the failure event, and the graded warm-tank pricing layers are
unreachable at the sale gate.

Counts: 0 Critical, 2 High, 6 Medium, 8 Low. Previous findings: 0 resolved, 1
partially resolved, 4 still present. Remediation claims: WARM_TANK resolved,
alert enabling tool resolved, cold-chain counterfactual only partially
resolved.

## Key sources

`src/farmbench/engine/dairy-operations.ts#dairyTankTick`, `#nextTankTempC`,
`#tankDumpShare`, `#tankDumpNotice`, `#milkSpoilageShare`,
`#headWeightedTankTempC`, `#milkOutletBlock`, `#dumpedMilkLossCents`;
`src/farmbench/engine/livestock-tick.ts` (lines 608-654, 1544-1554,
1801-1813); `src/farmbench/tools/livestock/registry-livestock-sales.ts`
(lines 938, 1008-1043, 1249-1289); `src/farmbench/tools/registry/animal-care.ts`
(`manage_dairy`, lines 1919-2361); `src/farmbench/engine/labour-management.ts#resolveNightEmergency`;
`src/farmbench/engine/labor-system.ts#resolvePersistedNightEmergencies`;
`lat.md/livestock.md#Dairy and processing`;
`lat.md/livestock-systems.md#Herd-state settlement: grades, slots and tank temperature`.
