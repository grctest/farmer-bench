# 05 — Partial coverage

## Question
Is a zone commit refused until its coverage is fully applied?

## Documented intent
Docs: `isZoneComplete` decides closure at >=100% and `commitZone` refuses incomplete zones.

## Source-verified trace
`work-orders.ts#isZoneComplete`:1081-1083 (`zoneProgressOf >= 100`); `zone-commit.ts`:71 throws `TypeError` for incomplete zone; `commitZone`:1113 throws likewise. `advanceWorkOrder` keeps `doneAcres` acres-exact (`work-orders.ts`:976-997); `assertCoverageInvariants` at 966/1056.

## Runtime probe
Runtime-probed: `applyZoneCompletion` on a zone not at 100% threw `TypeError` as documented (synthetic probe).

## Verdict
**WORKS** for the commit gate. Note `assertCoverageInvariants` is called inside `advanceWorkOrder`, not at the commit site — see prompt 12.

## Finding and fix
No change required here.

**Fix:**
