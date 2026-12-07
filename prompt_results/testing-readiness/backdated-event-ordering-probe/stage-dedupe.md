# Stage: re-file dedupe

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Yes | `claim_disaster_aid` returns `ALREADY_FILED`. |
| Reachable | Yes (source-verified) | [[src/farmbench/tools/registry/disaster-aid.ts#disasterAidToolEntries]] lines 235-248. |
| Executed | Not runtime-probed | - |
| Effective | Same field/key: yes. Different field: no. | Recovery cap is keyed by field. |
| Observable/recoverable | Yes | `ALREADY_FILED` carries `dedupeKey`. |
| Settled/durable | Yes | Dedupe key is appended to `programsState.applications`. |
| Repeatable/economical | Yes | Deterministic string key. |

## Per-stage trace

- **Dedupe key:** `disaster_aid:<kind>:<event>:<field|farm>:<year>`
  ([[src/farmbench/tools/registry/disaster-aid.ts#disasterAidDedupeKey]]).
- **Handler check:** on a second claim with the same key, `applications.includes(dedupeKey)` returns
  `ALREADY_FILED` and no ledger/scheduled change (lines 241-248). This satisfies "re-filing pays nothing" for the
  same kind/event/field/year.
- **Bypass via a different field (gap):** the recovery cap key is `disaster_recovery:<event>:<field|farm>:<year>`
  ([[src/farmbench/engine/disaster-aid.ts#disasterRecoveryKey]]) and the dedupe key also embeds the field, but the
  *filing* is keyed only by event+year ([[src/farmbench/engine/disaster-aid.ts#aidFilingFor]] /
  [[src/farmbench/engine/disaster-aid.ts#recordAidFiling]]). A caller can:
  1. file once, claim farm-level (`fieldId` omitted) up to the full-farm cap,
  2. re-file the same event (the filing row is replaced, last write wins),
  3. claim again with `fieldId=A`; the dedupe key differs and `priorRecoveryCents` for field A is 0, so the
     per-field cap resets.

  The shared pool (`feed_disaster`/`grazing_disaster`) does shrink, so the drain is bounded by the pool, but the
  per-event recovery ceiling is defeated and the same loss is paid more than once.
- **Filing overwrite:** `recordAidFiling` filters out the prior entry for the same event+year before appending
  (lines 94-103), so a backdated re-file silently changes the loss day/acres a later claim trusts. The dedupe key
  prevents a *repeat claim*, but not a *re-filing that enables a different-field claim*.
- **Bounded list:** the filing list is sliced to the last 24 entries (line 103); with more than 24 event-years the
  oldest filing is dropped while its applications/dedupe rows remain.
