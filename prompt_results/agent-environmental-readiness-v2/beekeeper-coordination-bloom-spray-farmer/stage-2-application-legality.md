# Stage 2 — Application legality (beekeeper coordination / bloom spray)

**Intent.** `pollinatorAllowed` should block or warn on spraying a blooming crop beside hives (`lat.md/compliance-trade.md`).

**Source-verified [S].** `application-constraints.ts#pollinatorAllowed:270` is consulted in the spray decision path at `:440` and `:1372`; `#driftOffTarget:285` is consulted at `:353` and `:1317`. An insecticidal application at bloom with pollination sensitivity is flagged `POLLINATOR` and requires an override (`crop-completion.ts:2088-2104` uses `bloomSpray` evidence).

**Findings.** No open finding at this stage — blooming-crop pollinator blocks and off-target drift restrictions are enforced and confirmed live this run (previously reported resolved; verified).
