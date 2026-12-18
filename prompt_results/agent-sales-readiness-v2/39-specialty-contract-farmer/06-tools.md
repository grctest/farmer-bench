# Stage 6 — Tools

Question: are `specialtyMarketToolEntries` exposed and routed by the dispatcher?

## What works

- **source-verified** `tools/registry/markets-specialty.ts#specialtyMarketToolEntries`
  (`:364-1640`) is spread into the single registry at `tools/registry.ts` (`:171`, imported
  `:84`). It registers six entries:

  | Order | Tool | Phase |
  |---|---|---|
  | 31.5 | `sign_specialty_contract` | M/A/E |
  | 31.6 | `file_specialty_document` | M/A/E |
  | 31.7 | `sample_lot` | M/A/E |
  | 31.8 | `record_isolation` | M/A/E |
  | 32 | `get_specialty_terms` | `*` |
  | 33 | `settle_specialty_contract` | M/A/E |

- **source-verified** The dispatcher routes by `TOOL_REGISTRY`/`TOOL_BY_NAME`
  (`runner/dispatcher.ts#invokeTool`), and there is no `available(state)` predicate on these
  entries, so all six are advertised in the opening state.
- **runtime-probed** `--seed 1` `tools` listed all six (`sign_specialty_contract`,
  `file_specialty_document`, `sample_lot`, `record_isolation`, `get_specialty_terms`,
  `settle_specialty_contract`), and each was invoked successfully or with a domain code in
  the probes: sign `OK`, file `OK`, sample `OK`, settle `MISSING_DOCUMENT` /
  `IDENTITY_GATES_FAILED` / `VALIDATION_ERROR`, reserve slot `SLOT_RESERVED`.
- **source-verified** The dispatcher enforces one closed schema per tool
  (`runner/tool-validation.ts#validateToolArgs`), which is why caller identity marks are
  rejected before the handler (stage 4).

## What is broken or missing for an agent

- **source-verified (Medium)** The signed-contract delivery row is inert:
  `sign_specialty_contract` appends a `delivery` scheduled item with `amountCents: null` and
  no `quantity` (`markets-specialty.ts:514-532`), while the only generic delivery-miss
  settlement requires `(item.quantity ?? 0) > 1e-9`
  (`engine/market-system.ts#applyDeliveryWindowMisses` `:1023-1037`). Nothing else consumes
  `SPEC-DELIVERY-<contractId>`, so a missed specialty delivery has no penalty and the row
  never clears.
- **source-verified (Medium)** `reserveSlot` returns `SLOT_RESERVED` through a handler that
  commits a scheduled delivery and a slot counter (`markets-specialty.ts:871-892`,
  `reserveProcessorSlot` `:1658-1702`), but `toolStatusForCode('SLOT_RESERVED')` resolves to
  `rejected` (`tools/registry-types.ts:434-452`; `SLOT_RESERVED` is registered at
  `tool-codes.ts:394`). The probe showed `{"ok":false,"code":"SLOT_RESERVED", ...}` for a
  successful reservation.
- **source-verified (Low)** The slot reservation is keyed by an arbitrary caller
  `buyer`/`deliverySlot` string (`:1658-1702`) with no check that the programme publishes the
  slot or that the buyer exists; the same unchecked pair is consumed at settlement
  (`postSpecialtySettlement`, `:1810-1845`).
- **source-verified (Low)** `markets-specialty.ts#specialtyContractDeadlines` (`:98-122`)
  has zero callers; `observe-alerts.ts#namedDeadlines` (`:655-672`) re-implements the same
  deadline push. A published function with no live caller is a defect under this audit.
- **source-verified (Medium)** There is no contract lifecycle: `sign_specialty_contract`
  returns the first `status === 'signed'` contract for a programme forever (`:464-480`), and
  no handler writes the declared `'cancelled'` status (`specialty-contracts.ts:20`;
  repo-wide grep). A settled or recurring (florist) contract cannot be cancelled or renewed.
- **source-verified (Low)** `settle_specialty_contract` is the only specialty outlet that
  prices the premium; `sell_spot`/`sell_elevator` accept a programme-identified lot as
  generic grain with no warning that the IP premium is forfeited (`engine/markets.ts#sellSpotLot`
  has no specialty-identity gate). That is a valid free-will choice but a discoverability gap.

## Fix

1. Give the signed-contract delivery row a quantity and settle it (standing hit + cash
   penalty) or drop the row and rely on the deadline scanner; do not leave an unsettled
   `delivery` row (`markets-specialty.ts:514-532`, `market-system.ts:1023-1037`).
2. Add `SLOT_RESERVED` to the informational result codes (or return `OK` with
   `slotReserved: true`) so a successful reservation is `ok` (`registry-types.ts:420-431`).
3. Validate `buyer`/`deliverySlot` against the programme's published slots at reservation and
   settlement (`:871-892`, `:1810-1845`).
4. Delete `specialtyContractDeadlines` or make `namedDeadlines` call it; one authority for the
   deadline row (`markets-specialty.ts:98-122`, `observe-alerts.ts:655-672`).
5. Add a `sell_spot`/`settle_elevator` warning when a lot carries `specialtyIdentity` so the
   agent knows the premium requires `settle_specialty_contract`.

Evidence: **source-verified** + **runtime-probed**.
