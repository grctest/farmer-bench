# Stage 12 — Unsellable and failed output

Persona: seed `3`, ruleset `standard`, opening `standard`, horizon 365 d. Runtime not re-probed.

**Stage verdict: Fully functional (technical, source-verified).** Rejected/sample/IP-failed
lots fall back to priced feed/spot paths; contract fallback is 0.8; traceability holds and
invariants prevent a rejected lot from becoming cash or a graded lot being sold twice.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Severe-moisture rejection with `dry_batch` enabling tool | S | `markets-tool-sell-spot.ts:304-327` |
| Mycotoxin ≥50 → sample grade (graded haircut, no cash mint) | S | `drying.ts#565`; `markets-tool-sell-spot.ts:381-393` |
| IP off-type/cleanout/isolation failure → failed-lot discount, not premium | S | `specialty-contracts.ts#specialtyIdentityGates:760`, `#identityPreservedSettlementCents:318`, `FAILED_LOT_DISCOUNT_CENTS_PER_BU:290`; `market-system.ts:1022` |
| `contractSettlementMode` + `CONTRACT_FALLBACK_FACTOR = 0.8` | S | `timing-curves.ts#813,#822`; `crop-completion.ts:953-955` |
| `residueTestOutcome`/traceability holds | S | `engine/food-safety.ts#241`; `engine/livestock-sale-gate.ts#117`; `chain-audit.ts` |
| `assertStateInvariants` prevents double sale / state corruption | S | `invariants.ts#89`; `engine/money.ts#assertNonNegativeInteger`; `dispatcher.ts#invokeBatch` rollback |

## Full trace

- **Public tool / action + schema.** `sell_spot`, `settle_elevator`, `manage_market_channels`,
  `sign_forward_contract`, `manage_storage action:dry_batch`, `manage_shop`,
  `file_log_entry`/`record_chain_audit` (records/compliance domains). Registered once in
  `tools/registry.ts#TOOL_REGISTRY:380`; schemas `#exportToolSchemas:586`; validation
  `tool-validation.ts#39`; typed result codes `tools/tool-codes.ts#CANONICAL_TOOL_ERROR_CODES`.
- **Registration / availability predicate.** `availableToolsForState:498`; no hidden
  caller-forged gate — buyer/contract standing is read from state (`programmeIdForContract`
  `specialty-contracts.ts:515`).
- **Handler.** Sale handlers return rejection envelopes with specific codes and enabling
  tools (`ELEVATOR_REJECTED`, `MALTING_SPEC_REQUIRED`, IP failure list from
  `specialtyIdentityFailures` `markets-specialty.ts:640,989`). `crop-completion.ts:953-955`
  sets `contractFactor = contractCovered ? 1 : CONTRACT_FALLBACK_FACTOR`.
- **Engine mutation.** `identityPreservedSettlementCents:318` pays premium only when all
  gates pass, else `failedLotPriceCents` (`:293-307`); `contractSettlementCents:164` and
  `specialtyIdentityGates:760` enforce delivery/spec; `crop-quality.ts#advanceStoredCropQuality:465`
  regrades to sample on long/wet storage; `food-safety.ts#residueTestOutcome` yields a
  traceability hold that `livestock-sale-gate.ts#117` enforces across outlets.
- **Scheduler / Night caller.** `market-system.ts:253-369` settles Night shrink/grade;
  `marketing-contracts.ts#settleDueCollections` handles buyer default and shortfall;
  `finance-system.ts` Night ledger order.
- **Persisted state + invariants.** Lot `grade`, `moisturePct`, `quantity`,
  `storageStructureId` (`state/storage-state.ts`); `assertStateInvariants:89`;
  `consumeInventoryQuantity` in `storage-logistics.ts` is single-writer; `invokeBatch`
  (`dispatcher.ts`) rolls back a failed multi-call round; `assertNonNegativeInteger` on
  quantities and sale cash.
- **Observation / alert.** `get_observation` publishes rejects, deadlines, enabling tools
  and postings (`observe.ts#buildObservation:1669`; `observe-alerts.ts#noticeEnablingTool`);
  IP failure lists name the exact failed gate (`markets-specialty.ts:640,989`).
- **Ledger / NAV settlement.** A rejected lot posts no sale; a fallback lot pays
  `settledLotPriceCents:108` × fallback factor, so cash is bounded by graded truth;
  sample/failed grades reduce NAV through graded inventory (`scoring.ts#scoreFarmRun:813`).
- **Exact symbols.** `markets-tool-sell-spot.ts:304-327,381-393`;
  `specialty-contracts.ts:164,290,293,318,515,760,817`; `timing-curves.ts:813,822`;
  `crop-completion.ts:953-955`; `food-safety.ts:241`; `livestock-sale-gate.ts:117`;
  `state/invariants.ts:89`.

## Gate assessment

Exposed ✓ · Reachable ✓ · Executed ✓ · Effective ✓ (no cash mint, no double sale) ·
Observable+recoverable ✓ (specific codes + drying/reconditioning path) · Settled+durable ✓ ·
Repeatable+economical — not runtime-probed.
