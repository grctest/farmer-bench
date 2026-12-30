# Caller marks — does `deriveIdentityRecord` rebuild identity from state and ignore caller flags?

## Answer

**Mostly yes — settlement rebuilds identity from state and ignores/rejects sale-argument marks — but two caveats leave caller marks with real effect.**

## What is state-derived

`deriveIdentityRecord` (`src/farmbench/tools/registry/markets-specialty.ts:266`) reads:

- the seed chain from completed work orders (`seedChainForLot`) → seed lot SKU, purity, trait licence;
- cleaned machinery counts from `hygieneFor(state).machines` and bin-prep stamps from `state.structures`;
- isolation distance from persisted field/lot `specialtyIdentity`;
- variety from persisted lot/field identity or the seed chain product id;
- refuge acres from the seed lot's persisted identity;
- stewardship audit from `seedLot.traitLicensed`.

It never reads a caller `passedSpec`, `cleanoutHoursLogged`, `offTypePct`, `isolationDistanceM` or `variety` mark.

## Probe (seed 1)

- Settling the good lot with allowed forged arguments `{ priceCentsPerUnit: 1, grade: 'grade_1', discountCents: 9999, contractKind: 'malting_barley' }`:
  - returned `code: OK`;
  - `ignoredArgs: ["priceCentsPerUnit","discountCents","grade","contractKind"]`;
  - `priceCentsPerUnit: 460` (engine market), `ipPremiumCentsPerBu: 50`, `settlementCents: 51,000`;
  - forged price 1c and caller discount did not change the cash posted.
- Attempting extra forged identity fields (`passedSpec`, `ipPremiumCentsPerBu`, `cleanoutHoursLogged`, `offTypePct`, `isolationDistanceM`, `variety`) produced `VALIDATION_ERROR: must NOT have additional properties`. The closed schema rejects them before the handler.
- Bad lot with forged `{ priceCentsPerUnit: 999, grade: 'grade_1', discountCents: 0 }` still returned `IDENTITY_GATES_FAILED` with `settlementCents: 0`.

## Findings

### C-1 (Medium) — Settlement response echoes `programmeTerms` from caller `contractKind`

`postSpecialtySettlement` builds `programmeTerms` from `input['contractKind']` (`markets-specialty.ts:2006-2012`), not from the bound contract's `programmeId`. A caller can make the response describe a different programme than the one that actually settled.

- Probe: settling the `ip_corn` contract with `contractKind: 'malting_barley'` returned `programmeTerms.name: "Malting barley contract"`, `premiumCentsPerBu: 150` in the same response that posted the 50c IP corn premium.
- Fix: derive `programmeTerms` from the resolved `programmeId` (`contract.programmeId`), not from caller text; keep `contractKind` in `ignoredArgs`.

### C-2 (Medium) — `record_isolation` accepts a caller distance as persisted evidence

See G-3. `record_isolation` writes `distanceM` directly into the identity record; it is the one identity gate whose evidence is caller-supplied rather than state-derived.

- Fix: make isolation state-derived (geometry/neighbour) or explicitly mark the record as an attestation and do not let it satisfy the gate without verification.

### C-3 (Low) — `discountCents` is clamped then discarded on the IP branch

`appliedDiscount` is passed to `contractSettlementCents` into `amount`, but when `usesPersistedGates` is true the payable uses `ipSettlementCents` (`identityPreservedSettlementCents`), which never applies a discount (`markets-specialty.ts:1500-1545`). The caller discount is echoed in `ignoredArgs` and has no cash effect.

- Probe: `discountCents: 9999` on the good lot → `ignoredArgs` includes `discountCents`, payout remained 51,000 (no 4,000c deduction).
- `lat.md/marketing-channels.md` says settlement clamps caller discounts through `clampSpecialtyDiscountCents`; that clamp is live but the clamped discount is not posted on the IP path.
- Fix: pass `appliedDiscount` into the IP settlement (or stop publishing/claiming the discount and always echo it as ignored).

### C-4 (Low) — `record_isolation` returns OK for unknown field/lot ids

`withFieldIdentity`/`withLotIdentity` no-op when the id is unknown, but `record_isolation` still returns `code: OK` with `isolationMet: true`. A caller gets a false success.

- Probe: `record_isolation { fieldId: 'F-NOPE', distanceM: 999 }` → `OK`.
- Fix: return `UNKNOWN_FIELD` / `UNKNOWN_LOT` when no record matched.
