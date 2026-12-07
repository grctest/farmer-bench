# Findings and fixes — seed-production farmer

Fixed setup: seed 42, ruleset `realism_v1`, opening "standard diversified farm", 365 days, runtime **not re-probed**.

## Summary

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 5 |
| Low | 1 |

Historical note: the prompt says SP-02 also reproduces, but no current `lat.md` section or source symbol names it, and the dated audit is not authoritative for current status. SP-02 is recorded as **historical/unverified identity** and is not re-reported as an open finding.

---

## SP-01 — Saved-seed flags trusted and fine not idempotent (Medium)

- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/tools/registry-work-order-activation.ts` (lines 642-645); `src/farmbench/engine/specialty-contracts.ts#postStewardshipFine` (lines 650-677); callers `registry-work-order-planting.ts:1069`, `registry-work-order-activation.ts:664`
- **Why:** the activation branch decides `plantingBlocked` from caller-supplied `usedSavedTraitSeed`/`savedTraitSeed` rather than persisted lot state, and `postStewardshipFine` has no lot key or stamp, so the same lot can be fined 50,000c more than once across planting and activation or repeated calls.
- **Exact fix:** derive the saved-seed condition from the seed lot (`seedLot.traitLicensed === false`) and make the fine idempotent by stamping `specialtyIdentity.stewardshipFinePosted` on the lot before posting, refusing a repeat.
- **Positive regression:** one unlicensed lot → exactly one 50,000c fine across both paths.
- **Negative regression:** a false caller flag on a licensed lot does not block or fine; a second call for the same lot is refused without a ledger entry.

## SP-03 — `seedSkuGateMet` fails open (Medium)

- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/specialty-contracts.ts#seedSkuGateMet` (lines 638-648)
- **Why:** it returns `true` when `programmeId` or `skuId` is undefined, and when the programme terms are unknown. A missing programme id therefore bypasses the approved-SKU check entirely.
- **Exact fix:** when a signed contract exists but its programme is unknown, return `false` (fail closed); only return `true` when there is genuinely no programme-scoped seed requirement, and make that explicit via a named predicate.
- **Positive regression:** signed `ip_corn` with an unapproved SKU → refused.
- **Negative regression:** no specialty contract → planting allowed (legacy behaviour preserved).

## SP-04 — Isolation enforced only at delivery (Medium)

- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/tools/registry/markets-specialty.ts` (lines 737-747); `src/farmbench/engine/specialty-contracts.ts#IP_ISOLATION_REQUIRED_M` (line 306)
- **Why:** the 50 m isolation distance is compared only when a specialty lot is sampled/delivered. A field inside the distance can be planted and farmed for a season before failing, and there is no planting-time warning.
- **Exact fix:** at planting of an IP programme crop, read neighbouring trait-field distances from persisted field state and refuse (or warn with a named code) when below `IP_ISOLATION_REQUIRED_M`; keep the delivery check as the final gate.
- **Positive regression:** planting ≥50 m from a trait field proceeds.
- **Negative regression:** planting 10 m away is refused with `IP_ISOLATION_BREACH` before seed is charged.

## SP-06 — Relicensing charges a fine, not a state-derived quote (Medium)

- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/tools/registry/inputs.ts#relicense_seed` (lines 516-601); `src/farmbench/engine/specialty-contracts.ts#stewardshipAudit` (line 401)
- **Why:** the prompt expects a legitimate purchase restored at a state-derived quote with caller prices ignored. The tool instead requires a pre-recorded receipt and charges the fixed 50,000c stewardship fine; there is no quote and no caller-price echo, and a second call charges again.
- **Exact fix:** derive a seed purchase quote from catalog seed price and lot quantity, expose it, echo any caller price as `ignoredArgs`, and mark the lot relicensed so the charge is once.
- **Positive regression:** a licensed receipt → quote equals catalog × quantity, lot becomes plantable.
- **Negative regression:** caller-supplied lower price is ignored; a second relicense is refused.

## SP-07 — The seed SKU is not a distinct product (Medium)

- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/specialty-contracts.ts#isApprovedSeedSku` (lines 597-613); `#identityPreservedSettlementCents` (lines 361-380)
- **Why:** the SKU is normalized to a grain product id and the premium is paid per bushel on a grain lot. No `seed_*` output lot exists, so "the seed SKU itself is the product" is not representable as inventory distinct from commercial grain.
- **Exact fix:** mint a seed-lot identity at harvest when the stand was grown under a seed programme (e.g. `seed-corn::<lot>` product with provenance), and settle the premium on that lot identity rather than a bushel-default grain lot.
- **Positive regression:** a program-grown crop yields a seed-identity lot that settles at the seed premium.
- **Negative regression:** a non-programme crop stays a ordinary grain lot with no seed premium.

## SP-05 — Stale prompt symbol locations (Low)

- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/specialty-contracts.ts` (lines 306, 383, 413, 597, 638, 650)
- **Why:** the prompt cites `src/farmbench/engine/agronomy.ts#isApprovedSeedSku`, `#seedSkuGateMet`, `#IP_ISOLATION_REQUIRED_M`, `#REFUGE_REQUIRED_PCT` and `#SAVED_TRAIT_SEED_FINE_CENTS`; all now live in `specialty-contracts.ts`. Dated line numbers are leads only.
- **Exact fix:** update the prompt/audit document to the current owner file.
- **Positive regression:** a doc-reference check resolves every cited symbol.
- **Negative regression:** citing `agronomy.ts` for these symbols must fail `lat check`.
