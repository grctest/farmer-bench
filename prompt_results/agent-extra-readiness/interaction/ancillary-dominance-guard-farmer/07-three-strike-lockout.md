# Stage 7 — Three-strike lockout

Do repeated capped calls wrongly accumulate strikes and lock the agent out of ancillary tools?

## Intent (docs)

`lat.md/error-model.md`: three failed calls trigger `LIMIT_REACHED`; `lat.md/enterprise-economics.md`: capped calls are accepted, not rejected.

## Source-verified

- Cap exhaustion envelopes carry `code:'OK'` (`finance.ts:2210-2227`, `:2363`), so `runner/dispatcher.ts#invokeToolInternal` does not count them as failures and `failureCounts`/`lockedCalls` are untouched. **[source-verified]**
- Only genuine rejections (`CAPACITY_EXCEEDED`, `NO_WORK_EVIDENCE`, `OWNER_CAPABILITY_BLOCKED`, etc.) produce `ok:false` envelopes and feed the strike path. **[source-verified]**

## Verdict

**Works.** The suspected "cap classified as rejection → three-strike lockout" seam does not exist in current source. No lockout finding; the zero-cash `OK` code remains an explicitness defect (F2).
