# Stage 5 — Stewardship

**Public tools/actions:** `order_input` refuge attestations (stage 3), `plant_field` seed-lot /
contract / seed-SKU gates (stage 4), `file_specialty_document` (markets, 31.6),
`record_isolation` (31.8), `sample_lot` (31.7), `settle_specialty_contract` (32),
`relicense_seed` (inputs, 51.15).

**Verdict:** **fully functional** with the documented program scope. Every gate the persona can
trigger reads persisted evidence (machine/structure cleanout stamps, field/lot identity, seed-lot
licence) rather than caller booleans; caller attestations at settlement are echoed in
`ignoredArgs`.

## Evidence matrix

| Claim | Evidence class | Source symbol / location |
|---|---|---|
| `refugeComplianceMet` and `REFUGE_REQUIRED_PCT = 0.2` | source-verified | `src/farmbench/engine/specialty-contracts.ts#refugeComplianceMet` L411-426, `#REFUGE_REQUIRED_PCT` L408 |
| `seedOrderRefugeCheck` reports but does not gate; `refugeOrderGate` fails closed for signed programmes | source-verified | `engine/input-market.ts#seedOrderRefugeCheck` L329-389, `#refugeOrderGate` L1253-1333 |
| Planting-side refuge check uses persisted contract requirement | source-verified | `registry-work-order-planting.ts` L1618-1660 |
| `cleanoutHoursRequired` 2h/machine + 1h/bin; evidence from persisted stamps | source-verified | `specialty-contracts.ts#cleanoutHoursRequired` L241-252, `#cleanoutEvidenceStatus` L265-277; `markets-specialty.ts` L279-341 |
| `stewardshipAudit` 50,000c fine / `LICENSE_REQUIRED` block | source-verified | `specialty-contracts.ts#stewardshipAudit` L396-405, `#SAVED_TRAIT_SEED_FINE_CENTS` L378; `registry-work-order-planting.ts` L1164-1176 |
| `seedSkuGateMet` fails closed for unknown programme, used at planting and activation | source-verified | `specialty-contracts.ts#seedSkuGateMet` L617-631; `registry-work-order-planting.ts` L1319, L2094; `registry-work-order-activation.ts` L673 |
| `file_specialty_document` / `record_isolation` registered once, provider args admitted via required-arg alternatives | source-verified | `markets-specialty.ts` L556-616, L694-756; `registry.ts#REQUIRED_TOOL_ARGS` L543-550 |
| Settlement ignores caller grade/variety/cleanout/refuge keys | source-verified | `markets-specialty.ts` L1360-1374 |

## Complete trace

- **Exposed.** All entries are single registrations. `file_specialty_document` and
  `record_isolation` have no hand-written schema, so their generated provider schema is built by
  `withRequiredArgs(fallbackInputSchema(...))`; `REQUIRED_TOOL_ARGS` supplies the aliases
  `contractId`/`contract_id`, `document`/`doc`/`documentId`, `fieldId`/`field_id`/`lotId`/`lot_id`,
  and `distanceM`/`distance` (registry.ts L543-550, L738-785). The persona can express every
  documented argument (source-verified).
- **Reachable.** Phase `M/A/E`; `file_specialty_document` needs a signed contract
  (`UNKNOWN_CONTRACT` otherwise, L571-576); `record_isolation` needs a field or lot and a finite
  non-negative distance (L714-730). `sample_lot` needs a real inventory lot (L640-642).
- **Executed.** `file_specialty_document` validates the document is in the programme's published
  list and is idempotent on duplicates (L578-614). `record_isolation` persists the measured
  distance on the field/lot identity seam (L731-754); `sample_lot` derives identity evidence from
  state and persists it (L670-687). `settle_specialty_contract` recomputes cleanout from machine
  `lastCleanoutYearIndex`/`lastCleanoutDay` and structure `lastBinPrepYearIndex` (L279-294),
  derives variety from persisted lot/field identity (L304-308), and derives off-type from seed
  purity (L302, L344). Saved-trait seed is detected from the seed-lot `traitLicensed === false`
  or `stewardshipAuditPassed === false` (L298-301).
- **Effective.** Gates are independent AND conditions: cleanout evidence `met` (never `no_evidence`
  from a 0/0 log), isolation ≥ 50 m (`IP_ISOLATION_REQUIRED_M`), off-type ≤ 2%
  (`OFF_TYPE_TOLERANCE_PCT`), approved seed SKU (`seedSkuGateMet`), and stewardship pass
  (`specialty-contracts.ts` L301-311, L617-631; `markets-specialty.ts#specialtyIdentityGates`
  L1216-1252). A failed lot is relabelled `_downgraded` and priced at commodity less 40c/bu
  (`failedLotPriceCents`, L331-375). Rejected saved trait seed posts the 50,000c fine through
  `postStewardshipFine` (`crop-completion`/`registry-work-order-planting.ts` L1165) and can be
  cleared only by `relicense_seed` (`inputs.ts` L523-592).
- **Observable and recoverable.** Each gate names its enabling tool: `sign_specialty_contract`,
  `get_specialty_terms`, `sample_lot`, `relicense_seed`, `manage_sprayer`, `manage_storage`.
  `record_isolation` reports `isolationMet`; `sample_lot` reports `gates` and `failed`.
  No caller boolean can clear a gate (`ignoredArgs` echo at L1360-1374).
- **Settled and durable.** Identity stamps persist on the lot and field seams; cleanout and bin-prep
  stamps are year/day-bound; settlement posts cash via `identityPreservedSettlementCents`
  (`markets-specialty.ts` L1375-1406) with a once-keyed chain. The fine posts to `fines`/`cash`
  (specialty-contracts.ts L640-648) and `relicense_seed` to `losses`/`cash` (inputs.ts L553-568).
- **Repeatable and economical.** `file_specialty_document` duplicates are `OK` with
  `filed:false`; `relicense_seed` on an already-licensed lot would still charge the fine (the
  handler does not short-circuit on `traitLicensed === true` — inputs.ts L536-591), which is a
  conservative retry path rather than a mint, but worth noting (source-verified, not elevated).

## Finding pointers

- None open. The persona's saved-trait and refuge/stewardship edges are live and state-derived.

## Notes / limitations

- Isolation distance is a **caller measurement** by design (`record_isolation` description);
  unlike refuge/cleanout it is not machine-derived. This matches the prompt's scope (it asks to
  verify *planted refuge and cleanout* evidence, not isolation), so no defect is raised.
- No runtime probe; gate evaluation is source-traced.
