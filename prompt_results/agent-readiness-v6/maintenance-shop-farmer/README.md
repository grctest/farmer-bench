# 45 — Maintenance-shop farmer: audit index

## Verdict

**Overall: Partially functional** (source-only; runtime **not re-probed**)
**Technical support:** Partially supported — orientation, parts ordering, Evening service scheduling with a live Night caller, shop repair jobs, dealer/yard repair, wear/breakdown rolls, and grounded pauses are all live in source. But repeat parts orders bypass lead time, bay capacity upgrades for free, Night auto-service resets condition to 100 without any booking, and dealer repair pricing is NAV-positive at low condition.
**Economic viability:** **Not established / adverse as priced.** No preventive-vs-reactive-vs-none fixed-seed lane exists for this persona; the priced seams that do exist (free bay hours, cond-scaled dealer quotes, flat-cost full-condition Night service) distort "uptime per dollar" in the agent's favour in ways that are exploits, not strategy.

Method: manual source trace only (read/glob/grep/lat_locate). No bash, tests, lint, typecheck, `lat check`, or providers. Claims labelled **source-verified** / **historical**. Design docs read (selective offsets): `lat.md/machinery-labor.md`, `scheduler.md`, `finance.md`, `finance-night.md`, `scoring.md`, `tool-catalog.md`, `tool-plumbing.md`, `enterprise-economics.md` (upkeep), root `README.md`, `CHANGELOG.md`. No runtime probe: seed/ruleset/opening/horizon = not probed (365-day design horizon). Note README states a single ruleset exists (former realism_v1 physics now baseline, no `--ruleset` flag) — prompt §3.7's standard/realism_v1 split is therefore reported as single-ruleset with realism-gated seams noted where found (committed-artifact/context + source grep).

## Files

| File | Stage |
|---|---|
| `01-orientation.md` | get_machinery_status, manage_shop due/status, get_observation |
| `02-parts.md` | manage_shop order — lead time, merging defect |
| `03-scheduling.md` | schedule_maintenance (Evening) → Night service; manage_shop due |
| `04-repair-jobs.md` | shop open/complete vs repair_machine dealer/yard |
| `05-breakdown-avoidance.md` | applyMachineWear/breakdownHazard/rollBreakdown/machineGrounded via createMachinerySystem |
| `06-value-effects.md` | fullConditionValueCents/withRecomputedResale/repair quotes/sale quote |
| `07-profit.md` | preventive vs reactive vs none reconciliation; missing lane |
| `findings-and-fixes.md` | severity-ranked findings + exact fixes + regressions |
| `verification.md` | verification scope and limits |

## Top findings

1. **High** — Repeat parts orders merge into the existing line keeping its original arrival day: second+ orders are instantly on-hand (lead time dead). (`shop.ts#orderParts:186-194`)
2. **High** — `manage_shop action=upgrade` raises bay hours to the 64h cap **free** (no cash, ledger, labour, or phase cost). (`shop.ts#upgradeShopBayHours:115-132`)
3. **High** — Dealer repair quote scales with *current* condition (`dealerRepairQuoteCents`), making low-condition dealer repairs NAV-positive (agent-visible `netNavCents > 0`), unlike shop full-basis pricing. (`machinery.ts:1045-1055`)
4. **High** — Night `runScheduledMaintenance` auto-services **any** overdue machine (booked or not) and resets condition to 100 for a flat 2%+12,000c — preventive scheduling is not the gate, and routine service is also a full repair. (`machinery-system.ts:2587-2680`)
5. **Medium** — `completeReadyRepairs` returns shop machines to service at readyTick before `completeRepairJob`, so condition/clock benefits lag usability; shop open allows duplicate jobs on one machine.
6. **Historical, resolved in current source** — MSH-12: event damage `condition:0` now routes through `withRecomputedResale` (`events.ts:1029`); fire/storm damage likewise canonical. Still-open historical framing in the prompt note is superseded as a *resale-staleness* claim (runtime not probed).
