# Claims log (advisory)

Append-only. Format:

```
CLAIM <WP-ID> <session-id> <ISO-time>
RELEASE <WP-ID> <session-id> <ISO-time>
```

Always prefer live contention signals (LEDGER status, CORE_BACKLOG claims, git status, recent mtimes) over this file - see 00-coordination-and-deferral-protocol.md section 2.4.
