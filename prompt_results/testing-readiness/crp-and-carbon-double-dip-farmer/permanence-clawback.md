# Path: permanence clawback

Scope: whether an early exit triggers a clawback instead of a clean credit
sale, and how it posts. Docs:
`lat.md/marketing-channels.md#Ecosystem markets`,
`lat.md/scoring.md#NAV and outcomes`.

## Rule

`ecosystemPermanenceClawback`
(`src/farmbench/engine/ecosystem-markets.ts:785-824`):

- returns zero when the record is not `verified` (`:791-793`),
- when `permanenceYears` is defined and `yearsHeld < permanenceYears`, claws
  back **twice** the credit payment (`paid * 2`), status `cancelled`, reason
  `permanence_breach` (`:794-807`),
- otherwise a declared reversal percentage claws back that share
  (`:808-823`), with a range guard `[0, 100]` (`:812-814`).

`permanenceYears` is set at enrollment to
`min(program.permanence_years, contractYears)`
(`src/farmbench/engine/ecosystem-markets.ts:189`), so it is always defined for
records created through the enrollment helper. `yearsHeld` is the shared
day-adjusted count (`ecosystemYearsHeld`, `:834-841`), used by both the preview
and the cancel handler.

## Posting

`cancel_ecosystem_enrollment`
(`src/farmbench/tools/registry/programs.ts:1691-1812`):

- `NOT_FOUND` / `ALREADY_SETTLED` / `UNKNOWN_PROGRAM` rejections
  (`:1703-1718`),
- `cancelEcosystemEnrollmentRecord`
  (`src/farmbench/engine/ecosystem-markets.ts:602-621`) cancels only when the
  clawback status is `cancelled` and zeroes the credits,
- the clawback posts as a ledger entry debiting `fines`, crediting `cash` up to
  available cash and `accounts_payable` for the remainder
  (`programs.ts:1740-1775`),
- processor standing is docked by `clamp(round(clawback/10_000), 1, 25)`
  (`:1784-1792`).

## Assessment

PASS for objective 3 on verified records: an early exit is a permanence breach
that cancels the record and posts a real liability rather than paying the
credit. The credit is still NAV-carried until the cancel or expiry happens
(see `nav-truth-and-observation.md`), and a cancel of an already-mature record
is a no-op `OK` (`findings-and-fixes.md` F6).

Runtime behaviour not re-probed.
