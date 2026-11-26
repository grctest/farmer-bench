# Stage 10 — Resale, auction and NAV

Entity: `grain_dryer`. Persona parameters: seed 1 selected but not executed; `standard`; canonical opening; 365-day horizon. Runtime dispatcher probes **not authorized**; claims source-derived or committed-artifact intent.

## Verdict

- Overall stage verdict: **Partially functional** (the controller is scored and serviceable; the dryer is not a saleable/scoreable asset).
- Technical support: `resaleValueAtCondition` and `auctionRealisedGrossCents` are live for machines (`engine/machinery.ts:266-278,1195+`) but cannot price a dryer because no dryer machine/structure exists. Disposal cannot remove a dryer together with its controller; NAV counts controller capital only (`scoring.ts:190-201`). No dryer fuel liability bucket exists.
- Economic result: controller NAV is condition-proportional; dryer resale/NAV **not verifiable**.

## Evidence matrix

| Claim | Evidence class | Source / artifact | Result |
|---|---|---|---|
| `resaleValueAtCondition`/`auctionRealisedGrossCents` are live sell/disposal callers for the dryer | source-verified | machinery.ts helpers live for `MachineState`; callers `tools/registry/machinery.ts:296,622`, `machinery-auction.ts:180`, `quotes.ts:431`; no dryer caller | **fail** (DRYER-012) |
| Price comes from source truth, not caller label | source-verified | machine resale basis `fullConditionValueCents` `machinery.ts:255-315`; auction engine-derived `machinery-auction.ts:180` | pass for machines; dryer N/A |
| Cash and NAV post once | source-verified | auction/machine sale postings in `tools/registry/machinery.ts`/`machinery-auction.ts`; controller capital NAV `scoring.ts:190-201` | pass for reachable assets |
| Worn/failed dryer worth less; disposal removes asset + controller | source-verified | controller condition scales NAV `scoring.ts:196-198`; no dryer asset or linked disposal | **fail** (DRYER-001/012) |
| `scoreFarmRun` counts dryer and outstanding fuel liability | source-verified | `scoreFarmRun` `scoring.ts`; NAV buckets include machines, structures, automation, sensors, water rights (`scoring.ts:511-604`); no dryer/fuel-liability bucket | **fail** (DRYER-003/012) |

## Full trace

- **Public tool/action + exact schema** — `sell_machine`/`auction` tools in `tools/registry/machinery.ts` and `tools/registry/machinery-auction.ts`; `get_machinery_status` (phase `*`) publishes `resaleValueCents`/`conditionAtResaleCents` (`machinery.ts:239-300`); `get_automation_status` publishes controller capital via profiles (`operations.ts:678-697`). No dryer sale tool [source-verified].
- **Registration / availability predicate** — machinery/auction entries assembled by `TOOL_REGISTRY` `tools/registry.ts:380-429`; no dryer predicate [source-verified].
- **Handler** — auction handler calls `auctionRealisedGrossCents` with state-derived fee/price (`machinery-auction.ts:180`); machine sale handler uses `resaleValueAtCondition` (`machinery.ts:296,622`) [source-verified].
- **Engine mutation** — machine sale removes machine and posts cash; controller purchase/service only mutate `extendedSystems.automationAssets` [source-verified].
- **Scheduler / Night caller** — none for sale (synchronous tool); controller wear at Night `automation.ts:518-550` [source-verified].
- **Persisted state + invariants** — `MachineState` in `state/land-state.ts`; `StructureState` in `state/storage-state.ts`; `AutomationAssetState` in `automation-assets.ts:159-167`; no dryer record [source-verified].
- **Observation / alert** — `get_machinery_status`/`get_automation_status` readouts [source-verified].
- **Ledger / NAV settlement** — `automationCapitalCents` dominates any dryer-adjacent NAV (`scoring.ts:190-201`); `computeDetailedNav` sums buckets `:511-604`; no dryer/fuel bucket [source-verified].
- **Exact source symbols** — `resaleValueAtCondition`/`fullConditionValueCents` (`engine/machinery.ts:255-278`); `auctionRealisedGrossCents` (`:1195+`); `machineryToolEntries` (`tools/registry/machinery.ts`); `auctionToolEntries` (`tools/registry/machinery-auction.ts`); `automationCapitalCents` (`engine/scoring.ts:190-201`); `computeDetailedNav` (`:511-604`); `scoreFarmRun` (`:...`) .
- **Evidence class** — [source-verified] for all code claims; [committed-artifact] for prompt intent; runtime **not re-probed**.

## Gates

| Gate | Status | Basis |
|---|---|---|
| Exposed | Partially | machine/auction tools exposed; no dryer sale tool |
| Reachable | Partially | controller disposal absent; machine resale reachable |
| Executed | Pass | machine sale/auction execute [source-verified] |
| Effective | Partially | dryer cannot be resold (DRYER-012) |
| Observable + recoverable | Pass | machine/controller status readable [source-verified] |
| Settled + durable | Partially | controller capital in NAV; dryer/fuel liability absent |
| Repeatable + economical | Not verifiable | no fixed-seed run [source-verified] |

## Findings raised here

DRYER-001 (Critical), DRYER-003 (High), DRYER-012 (Medium). See `findings-and-fixes.md`.
