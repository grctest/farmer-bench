# Test-spec alignment — re-audit (current source)

Read-only re-audit of the `require-code-mention` linkage between `lat.md/tests/**` and `tests/**`. This folder replaces the previous audit; all findings were re-verified against the current source rather than carried forward.

**Verdict:** the governance gate itself is healthy — `lat check` is green and every enforced spec leaf has exactly one code reference — but the surrounding test suite is red and three low-severity documentation/consistency gaps remain.

See [verification.md](verification.md) for the captured command output and [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked proposals. No repository file was changed.
