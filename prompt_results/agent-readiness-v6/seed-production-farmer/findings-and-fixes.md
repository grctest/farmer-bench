# Findings and fixes — seed-production farmer

Fixed setup: seed 42, ruleset `realism_v1`, opening "standard diversified farm", 365 days, runtime **not re-probed**.

## Summary

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 6 |
| Low | 1 |

(Counts after the enhancement pass: SP-01, SP-03, SP-04, SP-06, SP-07 and NEW-01 are Medium; SP-05 is Low.)

Historical note: the prompt says SP-02 also reproduces, but no current `lat.md` section or source symbol names it, and the dated audit is not authoritative for current status. SP-02 is recorded as **historical/unverified identity** and is not re-reported as an open finding.

---

## SP-01 — Saved-seed flags trusted and fine not idempotent (Medium, scope extended)

- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/tools/registry-work-order-activation.ts` (lines 642-645); `src/farmbench/engine/specialty-contracts.ts#postStewardshipFine` (lines 650-677); callers `registry-work-order-planting.ts:1069`, `registry-work-order-activation.ts:664`
- **Why:** the activation branch decides `plantingBlocked` from caller-supplied `usedSavedTraitSeed`/`savedTraitSeed` rather than persisted lot state, and `postStewardshipFine` has no lot key or stamp, so the same lot can be fined 50,000c more than once across planting and activation or repeated calls.
- **Exact fix:** derive the saved-seed condition from the seed lot (`seedLot.traitLicensed === false`) and make the fine idempotent by stamping `specialtyIdentity.stewardshipFinePosted` on the lot before posting, refusing a repeat.
- **Positive regression:** one unlicensed lot → exactly one 50,000c fine across both paths.
- **Negative regression:** a false caller flag on a licensed lot does not block or fine; a second call for the same lot is refused without a ledger entry.
- **Re-verified:** the caller-flag branch (`registry-work-order-activation.ts:640-655`), the lot branch and fine (`:659-675`), and the planting-path fine (`registry-work-order-planting.ts:1068-1080`) are unchanged (source-verified).
- **Correction (enhancement pass):** there is a third non-idempotent fine path. `settle_specialty_contract` stamps `stewardshipAuditPassed: false` on the lot and then calls `postLicenceFine` (`src/farmbench/tools/registry/markets-specialty.ts:843-854`; helper `:190-208`), which posts `losses`/`cash` with no once-key and no check of the stamp it just wrote. Every repeated settle call for the same lot fines again. This path also uses `losses` while `postStewardshipFine` uses `fines`, so the same licence breach lands in two different accounts.
- **Improved fix:** add a `stewardshipFinePosted` stamp (or a ledger once-key `stewardship:<lotId>`) shared by all three paths, post to one account, and refuse the fine (returning the existing audit code) when the stamp exists. Also clear the stamp only through `relicense_seed` (see NEW-01).

## SP-03 — `seedSkuGateMet` fails open (Medium)

- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/specialty-contracts.ts#seedSkuGateMet` (lines 638-648)
- **Why:** it returns `true` when `programmeId` or `skuId` is undefined, and when the programme terms are unknown. A missing programme id therefore bypasses the approved-SKU check entirely.
- **Exact fix:** when a signed contract exists but its programme is unknown, return `false` (fail closed); only return `true` when there is genuinely no programme-scoped seed requirement, and make that explicit via a named predicate.
- **Positive regression:** signed `ip_corn` with an unapproved SKU → refused.
- **Negative regression:** no specialty contract → planting allowed (legacy behaviour preserved).
- **Re-verified:** `seedSkuGateMet` still returns `true` for an undefined programme or SKU, unknown terms, or an empty approved list (`specialty-contracts.ts:638-648`); `isApprovedSeedSku` alone fails closed on unknown terms (`:597-613`) (source-verified).

## SP-04 — Isolation enforced only at delivery (Medium)

- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/tools/registry/markets-specialty.ts` (lines 737-747); `src/farmbench/engine/specialty-contracts.ts#IP_ISOLATION_REQUIRED_M` (line 306)
- **Why:** the 50 m isolation distance is compared only when a specialty lot is sampled/delivered. A field inside the distance can be planted and farmed for a season before failing, and there is no planting-time warning.
- **Exact fix:** at planting of an IP programme crop, read neighbouring trait-field distances from persisted field state and refuse (or warn with a named code) when below `IP_ISOLATION_REQUIRED_M`; keep the delivery check as the final gate.
- **Positive regression:** planting ≥50 m from a trait field proceeds.
- **Negative regression:** planting 10 m away is refused with `IP_ISOLATION_BREACH` before seed is charged.
- **Re-verified:** the only isolation comparison is `specialtyIdentityGates` at settlement (`specialty-contracts.ts:1228-1237`) fed by `record_isolation`'s caller-supplied distance (`markets-specialty.ts:704-758`); no planting path reads it (source-verified).
- **Improved fix:** the proposed "read neighbouring trait-field distances from persisted field state" has no datum to read: field state stores water/well/house setbacks (`engine/water-rights.ts:1736-1744`) and neighbours store distance/bearing (`engine/crop-interventions.ts:376-392`), but there is no field-to-field distance. Either add a persisted field-adjacency/geometry record at farm setup (then enforce `IP_ISOLATION_REQUIRED_M` at planting and settlement), or, if caller measurement is intended, have `record_isolation` echo the measured value as agent-attested evidence and make the settlement response say the isolation gate is attestation-only. Regression: a trait field 10 m away with a recorded 60 m attestation must still be refused once geometry is persisted.

## SP-06 — Relicensing charges a fine, not a state-derived quote (Medium)

- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/tools/registry/inputs.ts#relicense_seed` (lines 516-601); `src/farmbench/engine/specialty-contracts.ts#stewardshipAudit` (line 401)
- **Why:** the prompt expects a legitimate purchase restored at a state-derived quote with caller prices ignored. The tool instead requires a pre-recorded receipt and charges the fixed 50,000c stewardship fine; there is no quote and no caller-price echo, and a second call charges again.
- **Exact fix:** derive a seed purchase quote from catalog seed price and lot quantity, expose it, echo any caller price as `ignoredArgs`, and mark the lot relicensed so the charge is once.
- **Positive regression:** a licensed receipt → quote equals catalog × quantity, lot becomes plantable.
- **Negative regression:** caller-supplied lower price is ignored; a second relicense is refused.
- **Re-verified:** `relicense_seed` still requires `seed_receipt:<seedLotId>` and charges `stewardshipAudit(true).fineCents` with no quote and no caller price argument (`inputs.ts:540-560`); nothing checks whether the lot is already licensed, so a second call posts the fine again (`:578-598`) (source-verified). See NEW-01 for the companion defect that the first call does not clear the persisted breach flag.

## SP-07 — The seed SKU is not a distinct product (Medium)

- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/specialty-contracts.ts#isApprovedSeedSku` (lines 597-613); `#identityPreservedSettlementCents` (lines 361-380)
- **Why:** the SKU is normalized to a grain product id and the premium is paid per bushel on a grain lot. No `seed_*` output lot exists, so "the seed SKU itself is the product" is not representable as inventory distinct from commercial grain.
- **Exact fix:** mint a seed-lot identity at harvest when the stand was grown under a seed programme (e.g. `seed-corn::<lot>` product with provenance), and settle the premium on that lot identity rather than a bushel-default grain lot.
- **Positive regression:** a program-grown crop yields a seed-identity lot that settles at the seed premium.
- **Negative regression:** a non-programme crop stays a ordinary grain lot with no seed premium.
- **Re-verified:** the `seed-corn_early` -> `seed-corn` normalization is still at `specialty-contracts.ts:606-612` and settlement is still bushel-based over a grain lot (`:361-380`) (source-verified).

## SP-05 — Stale prompt symbol locations (Low)

- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/specialty-contracts.ts` (lines 306, 383, 413, 597, 638, 650)
- **Why:** the prompt cites `src/farmbench/engine/agronomy.ts#isApprovedSeedSku`, `#seedSkuGateMet`, `#IP_ISOLATION_REQUIRED_M`, `#REFUGE_REQUIRED_PCT` and `#SAVED_TRAIT_SEED_FINE_CENTS`; all now live in `specialty-contracts.ts`. Dated line numbers are leads only.
- **Exact fix:** update the prompt/audit document to the current owner file.
- **Positive regression:** a doc-reference check resolves every cited symbol.
- **Negative regression:** citing `agronomy.ts` for these symbols must fail `lat check`.
- **Re-verified:** all named symbols resolve in `specialty-contracts.ts` (`IP_ISOLATION_REQUIRED_M` :306, `SAVED_TRAIT_SEED_FINE_CENTS` :383, `plantingBlocked` :386, `stewardshipAudit` :401, `REFUGE_REQUIRED_PCT` :413, `refugeComplianceMet` :416, `isApprovedSeedSku` :597, `seedSkuGateMet` :638, `postStewardshipFine` :650); none remain in `agronomy.ts` (source-verified).

---

## New findings (enhancement pass)

## NEW-01 — Relicensing does not clear the persisted stewardship breach flag (Medium)

- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/tools/registry/inputs.ts#relicense_seed` invoke (lines 578-598); `src/farmbench/engine/input-market.ts#relicenseSeedLot` (lines 528-530); breach flag read at `src/farmbench/tools/registry/markets-specialty.ts` (lines 832-835).
- **Why:** a refused settlement stamps `specialtyIdentity.stewardshipAuditPassed = false` on the lot (`markets-specialty.ts:845-848`) and the settlement gate blocks on that flag even when `seedLot.traitLicensed` is true (`:832-835`). `relicense_seed` clears only `seedLot.traitLicensed` (`input-market.ts:528-530`) and adds `licensingReceipt`; it never resets `stewardshipAuditPassed`. The paid recovery path therefore cannot restore a lot that was once refused at settlement - the agent pays the 50,000c fine and the lot stays blocked forever - and each retry charges again (SP-06).
- **Exact fix:** in `relicense_seed`, after `relicenseSeedLot`, set `specialtyIdentity.stewardshipAuditPassed: true` (or delete the flag) so the persisted breach is cleared atomically with the licence, and gate the whole action on the lot not already being licensed.
- **Positive regression:** a lot stamped `stewardshipAuditPassed: false` plus a recorded receipt is relicensed once, pays one fine and settles afterwards.
- **Negative regression:** a lot that never breached is not fined by `relicense_seed`, and a lot with no receipt still returns `LICENCE_REQUIRED`.

## Enhancement pass summary

- SP-01: corrected (still Medium) - the caller-flag and non-idempotent fine defects are confirmed, and the settlement-path `postLicenceFine` third caller plus the `fines`/`losses` split were missing.
- SP-03: confirmed (still Medium) - fail-open at `specialty-contracts.ts:642-646`.
- SP-04: confirmed (still Medium) - fix assessed as needing improvement because no persisted field-to-field distance exists.
- SP-06: confirmed (still Medium) - no quote, fixed fine, repeat charge at `inputs.ts:540-598`.
- SP-07: confirmed (still Medium) - SKU normalized to a grain product and premium settled per bushel.
- SP-05: confirmed (still Low) - all cited symbols live in `specialty-contracts.ts`.
- SP-02: remains historical/unverified; the prompt asserts it reproduces but the report records no identity for it, and no current source symbol named SP-02 was found.
- Invalidated: none.
- New: NEW-01 (relicensing leaves the breach flag stuck, Medium).
- Counts: 5 confirmed / 1 corrected / 0 invalidated / 1 new.
