# Stage 8 — Evidence and settlement

Final verdict on owner-hour and injury bounds.

## Intent (docs)

`lat.md/enterprise-economics.md#Ancillary income`, `lat.md/community-welfare.md#Owner work capacity`, `lat.md/error-model.md`.

## Evidence assembled

- **[source-verified]** live chains: `isOwnerUnavailable` → `owner-health.ts#isOwnerAvailableForWork` → `scheduler/index.ts:279,800,1887`, `labor.ts:562,830`, `registry-work-order-activation.ts:266`, `scripted.ts:708`; `ownerAvailableFromState` → `finance.ts:1967`; `ownerHourConflict` → `finance.ts:2108`; `offFarmWageCents` → `finance.ts:2117`; settlement → `finance.ts:2229-2306`.
- **[runtime-probed]** seed-1 helper runs confirmed availability parity, `conflict(0,0)=false`, and zero wage for an unavailable owner.
- **[committed-artifact]** `d65e9624` unified the two availability predicates.
- No full dispatcher transcript (`bun` unavailable).

## Verdict

**The hour/injury bound is live and settled, and the cross-domain predicate split is fixed.** Three residual findings: refusal-code mismatch (F2), `ownerHours:0` custom-work bypass (F3), redundant zero-wage branch (F4).
