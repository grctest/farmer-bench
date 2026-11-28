# Stage — Audit failure

Audit lens: Active certification multiplies sale price while a failed audit must remove it.

## What this stage checks

Does a failed audit revoke the certificate and remove the premium?

## Sources consulted (re-run)

`src/farmbench/engine/certifications.ts#certificationAuditFires:~477`, `#suspendCertification:775`; `registry/certification.ts:411-413`; `registry/compliance.ts:1035`

Design intent: `lat.md/compliance-trade.md`, `lat.md/marketing-channels.md`, `lat.md/community-welfare.md`.

## Verified result

PARTIAL / IMPROVED — failure zeroing and suspension are live and now observable via `get_certifications` and compliance tools; the draw remains seeded (35%) with no deterministic request path.

## Findings

Linked findings: [F-02](findings-and-fixes.md#f-02)

## Fix pointer

Add a deterministic failing-seed scenario and expose the draw result.

Evidence labels and probe limits: see [findings-and-fixes.md](findings-and-fixes.md) and the [README](README.md).
