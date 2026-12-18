# Stage 2 - Contract and tools

Question: is `specialtyMarketToolEntries` fully exposed through the dispatcher (sign, document,
sample, settle)?

**Verdict: PARTIAL.** All six entries are registered and callable; the contract *lifecycle* and the
read-back surface are missing.

## Design intent (lat.md)

- `lat.md/tool-catalog.md` (Markets and logistics) names
  `src/farmbench/tools/registry/markets-specialty.ts#specialtyMarketToolEntries` as the specialty
  sale channel beside `marketsToolEntries`.
- `lat.md/tool-domains.md` (Registry groups) says the registry is one immutable catalog filtered by
  phase and state, and that every tool is registered once.
- `lat.md/marketing-channels.md` describes sign, documentation, sampling and settlement as the
  contract path.

## What the code does (source-verified)

`specialtyMarketToolEntries` (`src/farmbench/tools/registry/markets-specialty.ts` line 364)
registers exactly six tools, spread into the registry by `src/farmbench/tools/registry.ts` line 171:

| Order | Tool | Persists |
|---|---|---|
| 31.5 | `sign_specialty_contract` | contract seam + delivery scheduled item |
| 31.6 | `file_specialty_document` | document label on the contract |
| 31.7 | `sample_lot` | `specialtyIdentity` on lot and field |
| 31.8 | `record_isolation` | isolation fields on field/lot identity |
| 32 | `get_specialty_terms` | nothing (read) |
| 33 | `settle_specialty_contract` | cash/crop_sales, lot quantity, contract lot ids, slot counts |

The seed-1 probe confirms all six appear in the 511 tools available in the morning phase:

```
TOOLS: ["sign_specialty_contract","file_specialty_document","sample_lot",
        "record_isolation","get_specialty_terms","settle_specialty_contract"]
```

`sign_specialty_contract` writes `extendedSystems.signedSpecialtyContracts` through
`markets-specialty.ts#withSignedContracts`; the seam is validated by
`src/farmbench/engine/state/invariants-extra.ts` (unique ids, status union, signed date, slot/basis
strings). `file_specialty_document` refuses a document that is not in the programme's
`documents` list and is idempotent for duplicates.

## What is broken or missing

1. **No status / list / read-back tool.** There is no tool that lists signed contracts, filed
   documents or remaining documents after the fact. `sign` returns the id once; `file` returns
   `remaining` once. After context collapse or a restart the agent cannot recover them from the
   tool surface.
2. **No cancel or expire path.** `SignedSpecialtyContract.status` is `'signed' | 'cancelled'`
   (`specialty-contracts.ts`), but the only writer is `markets-specialty.ts`, and it never writes
   `'cancelled'`. The `cancelled` branch in the invariant and in `settle` is unreachable. The
   contract also has no expiry.
3. **The delivery scheduled item is never consumed.** `sign` appends `SPEC-DELIVERY-<contractId>`
   (`markets-specialty.ts` line 514). `postSpecialtySettlement` removes only items whose id starts
   `SPEC-DELIV-` **and** whose `productId === buyer` (line 1850); the contract item's product is the
   programme id and `buyer` is an optional free string, so the item usually survives settlement.
4. **Cap counts dead contracts.** `MAX_SIGNED_SPECIALTY_CONTRACTS = 12` is compared with
   `prior.length`, which includes any future cancelled contract.
5. **No buyer entity.** The contract carries no buyer id; `buyer` at settlement is an unvalidated
   string used only for slot keys, so there is no counterparty to hold standing.
6. **Signing is unconstrained by crop or seed.** Any programme can be signed at any time with no
   cash, acreage or seed check; the crop check is deferred (and largely absent, see Stage 3).

## Fixes

1. Add `get_specialty_status` (read-only) returning contracts, filed/missing documents, per-lot gate
   state and the programme unit.
2. Add `cancel_specialty_contract`, writing `status: 'cancelled'`, releasing the scheduled delivery
   and applying the published cancellation terms; or delete the unreachable status from the union.
3. Remove the delivery scheduled item in `postSpecialtySettlement` by contract id
   (`SPEC-DELIVERY-<contractId>`), independent of `buyer`.
4. Count only `status === 'signed'` contracts against the cap.
5. Bind a contract to a named counterparty from the catalog so standing and slots have an owner.

## Evidence

- source-verified: `markets-specialty.ts#specialtyMarketToolEntries`,
  `registry.ts` line 171, `invariants-extra.ts` signed-contract checks.
- seed-1 probe: `probes/probe-specialty-loop.ts` (tool list and successful sign).
