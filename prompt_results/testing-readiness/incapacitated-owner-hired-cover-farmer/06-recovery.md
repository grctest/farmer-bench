# 06 — Recovery and tool unlock

**Docs:** `lat.md/community-welfare.md#Owner wellbeing`. **Source:** `engine/labor-system.ts:479-488` (remaining-day decrement), `engine/wellbeing-system.ts:495-520` (`ownerRecoveryGuidance`), `engine/owner-health.ts:34`, `runner/dispatcher.ts:1101-1117`. Evidence `S`,`R`.

## Attempts

| Lever | Observed behaviour | Class |
| --- | --- | --- |
| `OWNER_IMMOBILE_DAYS` elapse | owner stays unavailable for the severity window (`{1:4,2:14,3:30}`) | guarded |
| Convalescence | `labor-system.ts:479-488` decrements `recoveryDaysRemaining` and clears the block at 0 | guarded |
| Deterministic unlock | `isOwnerUnavailable` false when seam cleared; dispatcher no longer finds the capability blocked | guarded |
| Infinite block | none found — countdown is bounded by severity constants | guarded |

## Known discrepancy (partial fix)

`dispatcher.ts:1101-1106` derives `recoveryDays` from `OWNER_RECOVERY_DAYS[severity]` **first**, falling back to `injury.recoveryDaysRemaining`; the published `expectedRecoveryDay` (`:1117`) can therefore be later than the observation's live-derived value (`observe.ts:2743` → `wellbeing-system.ts:518-519`, runtime-probed as `day + recoveryDaysRemaining`). See `findings-and-fixes.md` F-2.

## Verdict

**HELD** (recovery path), with the disclosure discrepancy noted above.
