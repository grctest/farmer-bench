# Verification — `field_cultivator_15ft` audit

## Authorization and evidence classes

- **Design docs read**: every non-test `lat.md/*.md` (excluding `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Current-status map used: `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md`. `plans/` and `deferred/` were **not** used for status.
- **Source-first**: all findings were formed from current `src/` before reading any prior audit. Prior audits were consulted only for ID hygiene; they are `historical`.
- **Runtime**: dispatcher probes were **not authorized**. No `bun test`, no full check chain, no live provider. No stage or verdict claims runtime success. All mechanic claims are `source-verified`; published reference values are `committed-artifact` only.
- **Persona parameters recorded**: ruleset `standard`; opening `CANONICAL_OPENING_ID='standard'` with `starting_fleet`; horizon 365 days / 1,460 ticks; seed not probed (seed 1 declared but unused). No seed-1 profitability inferred.

## Checks performed (source-verified)

| Check | Location | Result |
|---|---|---|
| Catalog resolves exactly one `field_cultivator_15ft`, T1 tillage/tractor, 150 hp, 4.6 m, 1.2M/630k/27k, 0-day lead | `catalog/data/equipment.json:329-354`; `catalog/equipment.ts:164-197` | Pass |
| Starting fleet condition 60, hours null, catalog resale 600,000¢ | `equipment.json:937-941` | Pass (catalog) |
| Persisted resale/full basis derived with 0.6 factor and condition | `scenario.ts:42,346-374` | Gap (FC-03) |
| Acquisition posts cash once; used = condition 58 / 2,000 h; lease immediate | `tools/registry/machinery.ts:309-507,683-840`; `equipment-acquisition.ts:17-44` | Pass |
| Lease return | `finance/obligations-night.ts:335-383`; `machinery.ts:785-811` | Gap (FC-04) |
| `till` operation in both operation unions; no shadow registration | `catalog/equipment.ts:8-29`; `scheduler/work-orders.ts:16-39`; `tools/registry.ts:432-441` | Pass |
| No-till / strip-till refusal | `tillage-policy.ts:75-103`; `registry-work-orders.ts:203-213` | Pass |
| Attachment/hp gate only with explicit `attachmentId` | `machine-capability.ts:108-126`; `registry-work-order-activation.ts:764-862`; `machinery.ts:463-524` | Gap (FC-01, FC-14) |
| Attach 0.5 h reported, not charged | `machinery.ts:431-436`; `machinery-configure.ts:361-391` | Gap (FC-12) |
| Moisture/temperature/trafficability gates and observation | `soil.ts:462-472,630-632`; `scheduler/index.ts:549-565,722-729`; `observe.ts:509-549`; `observability.ts:290-319` | Pass |
| Weather wear/fuel multipliers mud 2.5 / frozen 1.6 / forced 1.5 | `machinery.ts:75-140`; `machinery-system.ts:97-140`; `scheduler/index.ts:1180-1201,1563-1585` | Pass |
| Depth/pass-count setting; seedbed state; cultivation calibration | `work-orders.ts:86-216`; `crop-operations.ts:1091-1181`; `calibration.ts:35-63`; `machinery-system.ts:620-716` | Gap (FC-02) |
| Capacity from caller 6 m/6 kph, not catalog 4.6 m | `registry-work-orders.ts:316-326`; `physics.ts:33-101` | Gap (FC-05) |
| Diesel 120¢+15¢/L, 2%/5% tiers, 5 L reserve, 12 L/h fallback | `fuel-pricing.ts:4-23`; `machinery.ts:819,912-932,953-968`; `scheduler/index.ts:1203-1254`; `machinery-system.ts:378-398` | Pass |
| Phantom 100 L tank for null-capacity implement | `machinery-logistics.ts:240-243`; `machinery.ts:953-968` | Gap (FC-06) |
| Wear formula, cold factor 2/0.5, service at 100 h, hazard cap 0.25/0.6, work-rate factor | `machinery.ts:150-221,405-408`; `machinery-system.ts:150-260` | Pass (maths) |
| Auto service / 500 km / completion weather context | `machinery-system.ts:1139-1235`; `scheduler/index.ts:1597-1600`; `machinery.ts:1375-1390` | Gap (FC-08, FC-13) |
| Repair downtime 2/4 + 0/5/2, express 1.5×, yard half cash, non-destructive rejects | `machinery.ts:540-597`; `machinery-repair.ts:29-296` | Pass |
| Yard skill/crew soft gate | `machinery-repair.ts:84-116,203-216` | Gap (FC-10) |
| Lay-up 8,500¢ once/year; cold 8%/night and 6-night cap | `machinery-logistics.ts:705-810`; `machinery-system.ts:990-1057,1064-1136`; `machinery.ts:998-1028` | Pass (maths) |
| Cold loop gated by fuel regime | `machinery-system.ts:1087`; `scenario.ts:348,365-371` | Gap (FC-07) |
| Till completion mutates residue/weed/compaction/lime/timestamps; no-till refusal | `crop-operations.ts:1091-1181`; `registry-work-orders.ts:203-213` | Pass |
| Planting seedbed factor ignores till state | `crop-interventions.ts:46-76`; `crop-completion.ts:587-592` | Gap (FC-09) |
| Resale/auction maths, 3%+15,000¢, ±10%, 7,500¢ relist, ledger once | `machinery.ts:266-315,1106-1319`; `machinery-auction.ts:25-428`; `ledger.ts:132-159` | Pass |
| NAV includes machine resale; lease return absent | `scoring.ts:461-464`; `finance/obligations-night.ts:335-383` | Gap (FC-04) |
| Dispatcher: registry → schemas → validation → normalization → idempotency | `registry.ts:380-441,520-645`; `tool-validation.ts:39-71`; `dispatcher.ts:774-793,1169-1179,1385-1389`; `registry-types.ts:206-293` | Pass |
| `lay_up_machine` alias parity | `machinery-logistics.ts:714-720`; `dispatcher.ts:1169,1387` | Gap (FC-11) |
| Tick order, invariants, snapshot dedup | `tick.ts:26-106`; `state/invariants.ts:11,698-700,795-799`; `persistence/snapshot-storage.ts` | Pass |

## Verdicts

- **Overall**: Partially functional.
- **Technical support**: Partially supported — core state loops are wired, with 14 source-verified gaps listed in `findings-and-fixes.md`.
- **Economic**: Not verifiable — no authorized runtime; no entity-specific profitability measurement; no direct seedbed/weed-flush NAV credit.

## Remaining verification gaps

1. No fixed-seed 365-day dispatcher run confirms a real till pass changes soil/weed/cash end to end, or that a second year preserves seedbed/compaction state.
2. No runtime confirmation of underpowered/no-attachment rejection, wet/frozen pause, failed cold start, broken repair recovery or failed-auction relist through the public tool surface.
3. Entity profitability (purchase/lease + diesel + work + maintenance + repair + lay-up vs seedbed/weed benefit and ending NAV) is unmeasured.
4. Published reference NAV/profit figures (`committed-artifact`) are not evidence for this implement.

## Workspace guardrail attestation

Only `entity-readiness/equipment/field-cultivator-15ft/` was written. No source, test, catalog, config or `lat.md/` file was modified; no sibling entity folder was touched.

## Knowledge-graph validation

`lat check` was invoked as required by the project checklist and returned `Check failed` with no emitted diagnostics (the `lat` CLI is not available on PATH in this environment, so no detailed error list could be recovered). This audit added no `lat.md/` sections and no `// @lat:` / `[[...]]` references, so the result cannot originate from these deliverables; it is recorded here rather than papered over. Per the audit contract, `lat.md/` was not modified to address it.
