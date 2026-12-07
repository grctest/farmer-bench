# Findings and fixes - metered-export-outage-lien farmer

Ranked. No Critical, High or Medium findings remain in current source.

## Counts

| Severity | Count |
| --- | --- |
| Critical | 0 |
| High | 0 |
| Medium | 0 |
| Low | 2 |

---

## F104-N1 - Low - source-verified

- File/symbol: `src/farmbench/engine/power-system.ts#generatorUsable` (lines 143-147).
- Why: when `automationAssets` is absent, or present but contains no `generator_auto_transfer` asset, the function returns `true` and trusts the `power.autoTransfer` flag alone. A farm that kept the flag (e.g. restored state, migrated snapshot, or a sold asset path that missed the clear) could carry an outage without the physical transfer switch. The notice for `generator_auto_transfer` is explicitly notice-only (`automation-effects.ts:599-608`), so the flag is the only live authority here.
- Exact fix: require a serviced `generator_auto_transfer` asset when the asset collection exists, or derive `autoTransfer` from the asset rather than storing it independently. E.g. return false when `assets !== undefined && !assets.some(a => a.kind === 'generator_auto_transfer' && a.conditionPct > 0)`.
- Positive regression scenario: state with `power.autoTransfer = true` but no auto-transfer asset -> `generatorUsable` false, outage not carried, fuel not burned, and `powerAvailable` false.
- Negative regression scenario: state with a serviced auto-transfer asset -> `generatorUsable` true and a carried outage burns fuel exactly once per night.

---

## F104-N2 - Low - source-verified

- File/symbol: `src/farmbench/engine/power-system.ts#advancePowerNight` (lines 350-381).
- Why: when the outage ends (`remaining === 0`), `cause` is stripped from the persisted power state (`withoutCause`). Post-recovery diagnostics lose the cause even though the incident notices remain. This is a minor observability loss, not a corruption.
- Exact fix: retain a `lastCause` (or leave `cause` until the next outage) so status can report what happened.
- Positive regression scenario: after an outage ends, `get_power_status` still reports the last cause.
- Negative regression scenario: a new outage overwrites the last cause and `gridUp` returns to true.

---

## Prior M104-01..03 claims (re-audited, not re-reported as open)

- M104-01 caller `cause` persisted verbatim: not reproducible. `reportGridOutage` normalizes to a known cause or `unclassified` (`power-system.ts:268-283`).
- M104-02 `generatorUsable` false without a live asset: not reproducible as stated; code returns true (the inverse is F104-N1).
- M104-03 pledge/lien notice ids keyed by array length: not reproducible. Ids use `nextCreditSequence(funds)` plus `uniqueNoticeId` (`finance-credit.ts:813,834,888,935`).
