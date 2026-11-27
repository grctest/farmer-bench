# Stage 4: Caller marks

Does `deriveIdentityRecord` rebuild identity from state, ignoring caller-supplied flags?

## Design intent

lat.md/compliance-trade#Specialty contracts and identity preservation: identity comes from persisted records, never caller booleans.

## Source-verified evidence

- `deriveIdentityRecord` (`markets-specialty.ts:286-350`) reads seed chain, field/lot `specialtyIdentity`, hygiene records, work orders, structures and persisted variety — no caller identity flag.
- `passedSpec = usesPersistedGates && gates?.allMet === true` (`:1262`); caller `passedSpec`, `ipPremiumCentsPerBu`, `cleanoutHoursLogged`, `cleanoutHoursRequired`, `offTypePct`, `isolationDistanceM`, `grade`, `variety`, `varietyApproved` are all pushed to `ignoredArgs` (`:1365-1379`, `:1424-1427`).
- Caller `priceCentsPerUnit` is ignored at `:1285,1332-1334`; `discountCents` is clamped through `clampSpecialtyDiscountCents` (`:1338-1347`).

## Verdict

WORKS — forged caller marks cannot manufacture conformance or a price.

No stage-specific defect found; see `findings-and-fixes.md` for cross-cutting gaps.

---

Back to [README](README.md) · [Findings and fixes](findings-and-fixes.md)
