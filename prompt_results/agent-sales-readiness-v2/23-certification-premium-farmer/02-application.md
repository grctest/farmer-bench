# Stage 2 - Application: `apply_certification`

**Question:** is `createCertificationApplication` exposed through a public tool and does it
mutate real state?

## What the design docs promise

`lat.md/compliance-trade.md#Certifications` names
`src/farmbench/engine/certifications.ts#createCertificationApplication` as the entry point
and says enrolment refuses a transition that cannot finish in 365 days unless the caller
confirms through `certificationToolEntries`. `lat.md/tool-catalog.md#Compliance,
certification, and documents` lists the certification group as the rules-facing surface.

## What the code does

Tool: `apply_certification`, `tools/registry/certification.ts:83-253`, registered via
`certificationToolEntries` (`tools/registry.ts:173`).

Chain: dispatcher -> `apply_certification` -> `definitionsFrom` (catalog +
`certificationsWithTransitional`, `certification.ts:34-40`) -> duplicate check (`:122-136`) ->
acres bound (`:137-152`) -> `createCertificationApplication`
(`engine/certifications.ts:852-888`) -> unreachable confirmation (`:159-179`) ->
`certificationPracticeReady` (`engine/certifications.ts:441-524`) -> cash check (`:188-197`) ->
`postLedgerEntry` debit `marketing` / credit `cash` (`:198-220`) -> persisted
`extendedSystems.certifications.applications` (`:215-230`).

Observed behaviour:

- **Real mutation.** The application is appended to persisted state, cash is reduced by
  `fee_cents_per_acre * acres`, the ledger is balanced, and the result reports the
  application id, fee, transition years, days remaining, premium, annual record requirement
  and expected records.
- **Reachable one-season profile.** `organic_transitional` is in the shipped catalog
  (`catalog/data/certifications/certifications.json:33-61`) with zero transition years, 9%
  premium, 35% audit probability, 1,500 cents/acre and two annual records, so it enrols
  certified on day 1 without the `CONFIRM_REQUIRED` branch.
- **State-gated practice.** The enrolment checks covered-crop acreage, welfare standard,
  grazing/forage or pollinator evidence (`certifications.ts:441-524`), never caller answers;
  the `answers` key is declared but unread, and `input-schema-fallbacks.ts:548-560` discloses
  that.
- **Duplicate guard.** A suspended application still counts as enrolled
  (`certification.ts:122-136`), so the only way back is `reinstate_certification` (F-03).

## Assessment

**Works.** Exposed, reachable, real state mutation and real cash posting. This is the
strongest stage of the loop.

**Broken / missing.**

- Acreage is validated against **total field acres**, not covered-crop acres (F-15), so the
  fee can be paid for coverage the premium cannot use.
- `answers` and `notes` are declared in the schema but have no effect (disclosed for
  `answers`, not for `notes`).
- The application id embeds the current count, and the fee is an expense in the ledger while
  the same fee is carried as a NAV asset (F-09).

**Fix.** Bound `acres` by eligible-crop acreage, drop the unread schema keys (or echo them in
`ignoredArgs`), and make the fee's NAV treatment explicit.
