# Land-expansion / leasing farmer — source-only audit (v6)

Method: manual source audit only (read/grep/lat_locate). No bash, tests,
live providers or runtime probes (operator override). Runtime behaviour is
**not re-probed**; claims labelled source-verified / historical.

Persona (recorded, not executed): seed not probed; single realism ruleset;
horizon 365 days; strategy = credit → buy/lease land → water/drainage →
machinery → farm added acres → settle rent/tax/loans.

## Verdict
- **Overall: Partially functional**
- Technical support: Partially functional (finance Night, leases, auctions,
  credit, water, machinery all source-wired; duplicate rent-renegotiation
  registrations and alias tools remain)
- Economic viability: **Not verifiable** (no fixed-seed 365-day run executed)

## Index
1. [01-orientation.md](01-orientation.md)
2. [02-capital.md](02-capital.md)
3. [03-land-acquisition.md](03-land-acquisition.md)
4. [04-leasing.md](04-leasing.md)
5. [05-water-infrastructure.md](05-water-infrastructure.md)
6. [06-machinery.md](06-machinery.md)
7. [07-settlement-profit.md](07-settlement-profit.md)
8. [findings-and-fixes.md](findings-and-fixes.md)
9. [verification.md](verification.md)

## Historical leads re-verified
- F11-01 duplicate rent renegotiation (`negotiate_lease` +
  `request_rent_renegotiation`): **still present**, Low — see findings.
- Land-enterprise NAV double count: removed in `scoring.ts#assembleNav`
  (bucket exposed, excluded from total) — source-verified fixed.
- Lease structure/notice/termination + fixed finance Night order: live.
- `lat.md/agent-readiness.md` etc. absent as direct files (glob-verified).
