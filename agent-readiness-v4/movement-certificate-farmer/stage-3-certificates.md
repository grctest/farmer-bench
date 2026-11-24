# Stage 3 — Certificates (v4)

**Intended behavior (lat.md).** Issuing a certificate should gate movement under standstill and stamp a record that unblocks downstream transfers (`lat.md/livestock-systems.md#Movement, processing, and reportables`).

**Works now.** `issueMovementCertificate` (`src/farmbench/engine/livestock-movements.ts#issueMovementCertificate`) issues a real id, refuses a move under standstill or with over-head quantities, and stamps the id on the record; `manage_livestock action=movement certificateId=CERT-X` succeeded in the seed-1 probe and the certificate appeared in the read view. The certificate arguments are now in the exported schema and tool description (MVC-3 fixed).

**Broken / missing (MVC-1).** No sale, cull or processing path reads the certificate. The seed-1 probe recorded `CERT-X` and then successfully `cull_livestock`-ed the same herd with no certificate on the sale path. The persona's headline "certificates unblock sales" is still unimplemented. The residual T7 evasion path (`unreported === true` under high-path-AI) still permits a move with only a notice (`livestock-movements.ts:117-185`, MVC-8).

**Exact fixes.** Add `certificateForHerd` as a precondition in all four sale handlers returning `CERTIFICATE_REQUIRED`, optionally with a documented-movement premium; block or fine the `unreported` evasion.
