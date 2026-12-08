# Controlled drainage outlet entity audit

Fixed evidence setup: seed **42**, current ruleset, opening scenario **"standard
diversified farm"**, horizon **365 days**. No dispatcher/harness probe was run (not
authorized); runtime is **not re-probed**. `rg` is unavailable here; equivalent
Grep-tool / `grep -rn` patterns are in `verification.md`.

## Overall verdict

**Partially functional.**

- **Technical support:** the outlet actions are live and state-bound: `outlet` and
  `block`/`unblock` are dispatched by `manage_water_ops`, require an existing tile
  system, persist onto `field.drainage`, and the retention they create reaches both
  the effective drainage coefficient and the soil-water flux that drives
  trafficability and waterlogging yield penalties. The deficiencies are magnitude
  and durability, not reachability: the mm/day authority ignores the outlet's age,
  `outletSetDay` has no year stamp, and re-setting the outlet resets its age.
- **Economic result:** **not verifiable** - no fixed-seed controlled-vs-free
  comparison was run (prior caveat F-D2 still stands). Source shows retention raises
  soil water (good for drought, bad for trafficability/waterlogging), so the sign of
  the economic effect is context-dependent and unmeasured.

## Index

| File | Stage |
| --- | --- |
| `stage-01-identity-prerequisite.md` | Identity and prerequisite |
| `stage-02-set-outlet.md` | Set outlet |
| `stage-03-block.md` | Block |
| `stage-04-physics.md` | Physics |
| `stage-05-consequence.md` | Consequence |
| `findings-and-fixes.md` | Ranked findings with fixes and regression scenarios |
| `verification.md` | Evidence, commands and classes |

## Finding counts

Critical 0, High 0, Medium 1, Low 3.

## Enhancement pass

- Original verdict -> enhanced verdict: **Partially functional -> Partially functional** (unchanged).
- 4 original findings: 4 confirmed, 0 corrected, 0 invalidated; 0 new.
- Counts unchanged: **Critical 0, High 0, Medium 1, Low 3**.
