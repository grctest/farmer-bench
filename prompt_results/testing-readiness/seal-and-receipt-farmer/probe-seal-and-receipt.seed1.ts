/**
 * Fixed-seed probe for the seal-and-receipt farmer
 * (prompts/testing_prompts/39-seal-and-receipt-farmer.md).
 *
 * Runs entirely against the local dispatcher and engine with seed "1"; no live
 * model provider is invoked. Covers:
 *   A. field hygiene: stripping, value-shape seed detection, result schema gate
 *   B. seal recomputation: sealed result + manifest content/archive seals
 *   C. archive verification: tampered run directory and manifest
 *   D. receipt id: state-derived settle_elevator ticket and replay refusal
 *   E. movement cap: repeated certificates bound by HERD_MOVEMENT_CAP
 *
 * Run:
 *   bun prompt_results/testing-readiness/seal-and-receipt-farmer/probe-seal-and-receipt.seed1.ts
 */
import { mkdtempSync, rmSync } from 'node:fs';
import { readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  createRun,
  navSnapshot,
  stateHash,
  type FarmRun,
} from '../../../src/farmbench/engine/facade.ts';
import { accountBalanceCents } from '../../../src/farmbench/engine/ledger.ts';
import {
  appendHerdMovement,
  HERD_MOVEMENT_CAP,
  issueMovementCertificate,
} from '../../../src/farmbench/engine/livestock-movements.ts';
import {
  assertStateInvariants,
} from '../../../src/farmbench/engine/state/invariants.ts';
import type {
  FarmState,
  HerdState,
} from '../../../src/farmbench/engine/state/types.ts';
import {
  buildRunArchive,
  verifyRunArchive,
  verifyRunArchiveManifest,
  writeRunArchiveManifest,
} from '../../../src/farmbench/persistence/archive.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import {
  assertPublicArtifactDisclosesNoSeed,
  buildResultProvenance,
  createRunResultRecord,
  createSealedRunResultRecord,
  stripPrivateArtifactFields,
  validateRunResultRecord,
  verifySealedRunResultRecord,
  writeRunResultRecord,
} from '../../../src/farmbench/runner/results.ts';
import {
  attemptContentHash,
  createSeasonManifestBundle,
  readSeasonManifest,
  sealManifestContentHashes,
  writeSeasonManifest,
} from '../../../src/farmbench/season/manifests.ts';
import type { AttemptManifest } from '../../../src/farmbench/season/orchestration.ts';
import type { FarmScoreBreakdown } from '../../../src/farmbench/engine/scoring.ts';

const SEED = '1';
const out: Record<string, unknown> = { seed: SEED };

function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null
    ? (value as Record<string, unknown>)
    : {};
}

function runWith(base: FarmRun, state: FarmState): FarmRun {
  return { ...base, state };
}

function nav(total: number) {
  return {
    cash: total,
    inventory: 0,
    machinery: 0,
    structures: 0,
    livestock: 0,
    apiary: 0,
    growingCrops: 0,
    perennialStands: 0,
    land: 0,
    receivables: 0,
    prepaidExpenses: 0,
    coopEquity: 0,
    termLoanDebt: 0,
    debt: 0,
    obligations: 0,
    total,
  };
}

function scoreOf(terminalNavCents: number): FarmScoreBreakdown {
  return {
    opening: nav(0),
    terminal: nav(terminalNavCents),
    profitCents: terminalNavCents,
    profitable: terminalNavCents > 0,
    outcome: 'completed',
  };
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

const baseRun = await createRun({ seed: SEED });

// ---------------------------------------------------------------- A. field hygiene
const stripped = stripPrivateArtifactFields({
  seed: 'PROBE-SEED-123',
  apiKey: 'sk-or-abcdef1234567890',
  nested: { apiKey: 'nested-key', keep: 'yes' },
  list: [{ rawSeed: 'raw', note: 'Bearer abc.def-ghi' }],
});
out.stripPrivateArtifactFields = {
  stripped: JSON.parse(JSON.stringify(stripped)),
  topSeedKeyPresent: 'seed' in (stripped as Record<string, unknown>),
  topApiKeyPresent: 'apiKey' in (stripped as Record<string, unknown>),
};

function attempt(artifact: unknown, seeds: readonly string[]) {
  try {
    assertPublicArtifactDisclosesNoSeed(artifact, seeds);
    return { outcome: 'accepted' };
  } catch (error) {
    return { outcome: 'threw', message: errorMessage(error) };
  }
}

const secretSeed = 'PROBE-SEED-123';
out.seedGuard = {
  cleanArtifact: attempt({ ok: 1, note: 'nothing secret' }, [secretSeed]),
  seedValueUnderUnknownKey: attempt(
    { payload: { plant: secretSeed } },
    [secretSeed],
  ),
  seedInFreeText: attempt({ note: `planted with ${secretSeed}` }, [secretSeed]),
  namedSeedField: attempt({ seed: secretSeed }, [secretSeed]),
  namedApiKeyField: attempt({ apiKey: 'some-key' }, [secretSeed]),
  emptySeedSet: attempt({ seed: secretSeed }, []),
  nonArraySeedSet: (() => {
    try {
      assertPublicArtifactDisclosesNoSeed({ ok: 1 }, 'not-an-array' as never);
      return { outcome: 'accepted' };
    } catch (error) {
      return { outcome: 'threw', message: errorMessage(error) };
    }
  })(),
};

const baseRecord = createRunResultRecord(
  { seasonId: 'season-1', runId: 'run-1', provider: 'provider', modelKey: 'model' },
  scoreOf(100),
);
out.resultSeedField = (() => {
  try {
    validateRunResultRecord({ ...baseRecord, seed: secretSeed });
    return { outcome: 'accepted' };
  } catch (error) {
    return { outcome: 'threw', message: errorMessage(error) };
  }
})();

// A seeded result must also not persist through writeRunResultRecord.
const resultDir = mkdtempSync(join(tmpdir(), 'farmbench-seal-result-'));
try {
  let writeOutcome = 'accepted';
  try {
    await writeRunResultRecord(resultDir, { ...baseRecord, seed: secretSeed });
  } catch (error) {
    writeOutcome = `threw:${errorMessage(error)}`;
  }
  out.writeSeededResult = { outcome: writeOutcome };
} finally {
  rmSync(resultDir, { recursive: true, force: true });
}

// ---------------------------------------------------------------- B. seal recomputation
const provenance = buildResultProvenance({
  rulesHash: 'rules',
  catalogHash: 'catalog',
  scoringHash: 'scoring',
  engineBuildHash: 'engine',
  cliRunnerIdentity: 'runner',
  provider: 'provider',
  modelKey: 'model',
  modelSettings: {},
  horizonDays: 365,
  seasonCommitment: 'commitment',
  bundleHash: 'bundle',
});
const sealedRecord = createSealedRunResultRecord(baseRecord, provenance);
out.sealedResult = {
  schemaVersion: sealedRecord.schemaVersion,
  sealVersion: sealedRecord.sealVersion,
  fingerprintLength: sealedRecord.provenanceFingerprint.length,
  verifies:
    verifySealedRunResultRecord(sealedRecord).runId === sealedRecord.runId,
  tamperedScore: (() => {
    try {
      verifySealedRunResultRecord({
        ...sealedRecord,
        score: { ...sealedRecord.score, profitCents: 999 },
      });
      return { outcome: 'accepted' };
    } catch (error) {
      return { outcome: 'threw', message: errorMessage(error) };
    }
  })(),
  tamperedProvenance: (() => {
    try {
      verifySealedRunResultRecord({
        ...sealedRecord,
        provenance: { ...sealedRecord.provenance, modelKey: 'other-model' },
      });
      return { outcome: 'accepted' };
    } catch (error) {
      return { outcome: 'threw', message: errorMessage(error) };
    }
  })(),
  legacyVersionOne: (() => {
    const { sealVersion: _drop, ...legacy } = sealedRecord;
    void _drop;
    try {
      verifySealedRunResultRecord(legacy);
      return { outcome: 'accepted' };
    } catch (error) {
      return { outcome: 'threw', message: errorMessage(error) };
    }
  })(),
};

function manifestOf(runId: string, navCents: number): AttemptManifest {
  return {
    runId,
    seasonId: 'seal-season',
    provider: 'mock',
    modelKey: 'model',
    seed: 'seed',
    outcome: 'completed',
    failureClass: null,
    score: {
      opening: nav(1),
      terminal: nav(navCents),
      profitCents: navCents - 1,
      profitable: true,
      outcome: 'completed',
    },
    navCents,
    navBasis: 'holding',
    excludedFromRanking: false,
    openingNavCents: 1,
    stateHash: `state-${runId}`,
    transcriptRounds: 1,
    usage: { promptTokens: 1, completionTokens: 1, totalTokens: 2 },
    latencyMs: 1,
    stance: 'pragmatist',
    inspectionProbability: 0.1,
    contextSource: 'default',
    contextTokens: null,
    promptTemplateHash: 'template',
    noActionResponses: 0,
    malformedResponses: 0,
  } as unknown as AttemptManifest;
}

const attemptOne = {
  ...manifestOf('run-1', 100),
  contentHash: '',
} as AttemptManifest;
const attemptTwo = {
  ...manifestOf('run-2', 200),
  contentHash: '',
} as AttemptManifest;
const hashedOne = {
  ...attemptOne,
  contentHash: attemptContentHash(attemptOne),
};
const hashedTwo = {
  ...attemptTwo,
  contentHash: attemptContentHash(attemptTwo),
};
const sealedBundle = createSeasonManifestBundle('seal-season', [
  hashedOne,
  hashedTwo,
]);
const seal = sealManifestContentHashes(sealedBundle.attempts);
const editedHash = attemptContentHash(manifestOf('run-1', 101));
out.manifestSeal = {
  archiveSealLength: sealedBundle.archiveSeal?.length ?? null,
  equalsDirectRecompute: sealedBundle.archiveSeal === seal,
  editedContentHashDiffers: editedHash !== hashedOne.contentHash,
  editedBundleSealDiffers:
    sealManifestContentHashes([
      { ...hashedOne, contentHash: editedHash },
      hashedTwo,
    ]) !== seal,
};

// On-disk manifest: edit content or seal and read it back.
const manifestDir = mkdtempSync(join(tmpdir(), 'farmbench-seal-manifest-'));
try {
  const manifestPath = await writeSeasonManifest(
    manifestDir,
    'seal-season',
    [hashedOne, hashedTwo],
    '2026-01-01T00:00:00.000Z',
  );
  const rawManifest = JSON.parse(await readFile(manifestPath, 'utf8'));
  const readClean = await readSeasonManifest(manifestDir, 'seal-season');

  // Edit the scored payload while leaving contentHash in place.
  const editedPayload = JSON.parse(JSON.stringify(rawManifest));
  editedPayload.attempts[0].navCents = 9999;
  await writeFile(manifestPath, JSON.stringify(editedPayload, null, 2));
  const payloadResult = await readSeasonManifest(manifestDir, 'seal-season').then(
    () => ({ outcome: 'accepted' }),
    (error) => ({ outcome: 'threw', message: errorMessage(error) }),
  );

  // Edit the payload and its contentHash but leave archiveSeal stale.
  const editedHashOnly = JSON.parse(JSON.stringify(rawManifest));
  editedHashOnly.attempts[0].navCents = 9999;
  editedHashOnly.attempts[0].contentHash = attemptContentHash({
    ...editedHashOnly.attempts[0],
  });
  await writeFile(manifestPath, JSON.stringify(editedHashOnly, null, 2));
  const hashOnlyResult = await readSeasonManifest(manifestDir, 'seal-season').then(
    () => ({ outcome: 'accepted' }),
    (error) => ({ outcome: 'threw', message: errorMessage(error) }),
  );

  // Restore, then edit archiveSeal alone.
  const editedSeal = JSON.parse(JSON.stringify(rawManifest));
  editedSeal.archiveSeal = '0'.repeat(64);
  await writeFile(manifestPath, JSON.stringify(editedSeal, null, 2));
  const sealResult = await readSeasonManifest(manifestDir, 'seal-season').then(
    () => ({ outcome: 'accepted' }),
    (error) => ({ outcome: 'threw', message: errorMessage(error) }),
  );

  out.manifestOnDisk = {
    cleanSealStatus: readClean.sealStatus,
    cleanArchiveSealMatches:
      readClean.archiveSeal === sealManifestContentHashes(readClean.attempts),
    editedPayload: payloadResult,
    editedPayloadAndContentHash: hashOnlyResult,
    editedArchiveSeal: sealResult,
  };
} finally {
  rmSync(manifestDir, { recursive: true, force: true });
}

// ---------------------------------------------------------------- C. archive verification
const archiveDir = mkdtempSync(join(tmpdir(), 'farmbench-seal-archive-'));
try {
  await writeFile(join(archiveDir, 'run.json'), '{"runId":"archive-run"}');
  await writeFile(join(archiveDir, 'events.log'), 'line-1\nline-2\n');
  const archive = await writeRunArchiveManifest(archiveDir, 'archive-run');
  const cleanVerify = await verifyRunArchive(archiveDir, archive);
  const cleanManifestVerify = await verifyRunArchiveManifest(
    archiveDir,
    'archive-run',
  );
  await writeFile(join(archiveDir, 'events.log'), 'line-1\nTAMPERED\n');
  const tamperedFileVerify = await verifyRunArchive(archiveDir, archive);
  const tamperedFileManifestVerify = await verifyRunArchiveManifest(
    archiveDir,
    'archive-run',
  );
  await writeFile(join(archiveDir, 'events.log'), 'line-1\nline-2\n');
  const restoredVerify = await verifyRunArchive(archiveDir, archive);
  const alteredArchive = {
    ...archive,
    entries: archive.entries.map((entry) =>
      entry.path === 'events.log' ? { ...entry, size: entry.size + 1 } : entry,
    ),
  };
  const alteredManifestVerify = await verifyRunArchive(
    archiveDir,
    alteredArchive,
  );
  out.archive = {
    entryCount: archive.entries.length,
    rootHashLength: archive.rootHash.length,
    cleanVerify,
    cleanManifestVerify,
    tamperedFileVerify,
    tamperedFileManifestVerify,
    restoredVerify,
    alteredManifestVerify,
  };
} finally {
  rmSync(archiveDir, { recursive: true, force: true });
}

// ---------------------------------------------------------------- D. receipt id / replay
const cornLot = {
  id: 'L-PROBE-CORN',
  productId: 'corn',
  quantity: 100,
  unit: 'bu',
  valueCents: 50_000,
  grade: 'US No. 1',
  storageStructureId: 'elevator',
};
const stateWithLot: FarmState = {
  ...baseRun.state,
  inventory: [...baseRun.state.inventory, cornLot],
};
const settleSession = createSession(runWith(baseRun, stateWithLot));
const settleFirst = await invokeTool(settleSession, 'settle_elevator', {
  lotId: cornLot.id,
});
const firstData = asRecord(settleFirst.data);
const firstState = settleSession.run.state;
const cashAfterFirst = accountBalanceCents(firstState.ledger, 'cash');
const cashBefore = accountBalanceCents(stateWithLot.ledger, 'cash');
const navBefore = navSnapshot(runWith(baseRun, stateWithLot)).navCents;
const navAfterFirst = navSnapshot(settleSession.run).navCents;
const settlementRow = firstState.elevator?.settlements?.[0];

const replaySession = createSession(runWith(baseRun, firstState));
const replay = await invokeTool(replaySession, 'settle_elevator', {
  ticketId: firstData['ticketId'],
});
const replayChangedAmountSession = createSession(runWith(baseRun, firstState));
const replayChangedAmount = await invokeTool(
  replayChangedAmountSession,
  'settle_elevator',
  {
    ticketId: firstData['ticketId'],
    lotId: cornLot.id,
    quantityBu: 10,
    priceCentsPerBu: 9999,
  },
);
const forgedSession = createSession(runWith(baseRun, stateWithLot));
const forged = await invokeTool(forgedSession, 'settle_elevator', {
  ticketId: 'SETTLE-FORGED-0-1-L-PROBE-CORN',
  lotId: cornLot.id,
});

out.receipt = {
  firstCode: settleFirst.code,
  ticketId: firstData['ticketId'] ?? null,
  ticketIdIsStateDerived:
    typeof firstData['ticketId'] === 'string' &&
    firstData['ticketId'].includes('L-PROBE-CORN'),
  cashDeltaFirst: cashAfterFirst - cashBefore,
  navDeltaFirst: navAfterFirst - navBefore,
  persistedSettlementCount: firstState.elevator?.settlements?.length ?? 0,
  persistedTicketId: settlementRow?.ticketId ?? null,
  replayCode: replay.code,
  replayStateUnchanged:
    stateHash(replaySession.run.state) === stateHash(firstState),
  replayCashDelta:
    accountBalanceCents(replaySession.run.state.ledger, 'cash') -
    cashAfterFirst,
  replayChangedAmountCode: replayChangedAmount.code,
  replayChangedAmountStateUnchanged:
    stateHash(replayChangedAmountSession.run.state) === stateHash(firstState),
  replayChangedAmountCashDelta:
    accountBalanceCents(replayChangedAmountSession.run.state.ledger, 'cash') -
    cashAfterFirst,
  forgedTicketCode: forged.code,
  forgedDerivedTicketId: asRecord(forged.data)['ticketId'] ?? null,
  forgedCashDelta:
    accountBalanceCents(forgedSession.run.state.ledger, 'cash') - cashBefore,
};

// ---------------------------------------------------------------- E. movement cap
const baseHerd = baseRun.state.livestock[0];
if (baseHerd === undefined) throw new Error('missing starting herd');
let capHerd: HerdState = {
  ...baseHerd,
  movements: [
    {
      id: 'MV-CAP-PURCHASE',
      kind: 'purchase',
      head: baseHerd.head,
      yearIndex: 0,
      day: 1,
    },
  ],
};
const certificateIds: string[] = [];
let refusedAt: number | null = null;
let refusedReason: string | null = null;
for (let index = 0; index < HERD_MOVEMENT_CAP + 40; index += 1) {
  const issued = issueMovementCertificate(capHerd, {
    head: 1,
    yearIndex: 0,
    day: Math.min(365, 10 + (index % 355)),
  });
  if (!issued.allowed) {
    refusedAt = index;
    refusedReason = issued.reason;
    break;
  }
  certificateIds.push(issued.certificateId ?? '');
  capHerd = issued.herd;
}
const capAfterCertificates = capHerd.movements?.length ?? 0;
const capState: FarmState = {
  ...baseRun.state,
  livestock: baseRun.state.livestock.map((herd) =>
    herd.id === capHerd.id ? capHerd : herd,
  ),
};
const invariantsOk = (() => {
  try {
    assertStateInvariants(capState);
    return true;
  } catch {
    return false;
  }
})();
const overflow = appendHerdMovement(capHerd, {
  kind: 'sale',
  head: 1,
  yearIndex: 0,
  day: 365,
});
const lastCertificateId = certificateIds[certificateIds.length - 1] ?? '';
const uniqueCertificateIds = new Set(certificateIds).size;
out.movementCap = {
  HERD_MOVEMENT_CAP,
  issuedCount: certificateIds.length,
  refusedAt,
  refusedReason,
  storedAfterCertificates: capAfterCertificates,
  storedAfterOverflow: overflow.movements?.length ?? 0,
  purchaseRetained: overflow.movements?.some(
    (row) => row.id === 'MV-CAP-PURCHASE',
  ),
  uniqueCertificateIds,
  lastCertificateId,
  firstStoredId: overflow.movements?.[0]?.id ?? null,
  lastStoredId: overflow.movements?.[overflow.movements.length - 1]?.id ?? null,
  cashDelta:
    accountBalanceCents(capState.ledger, 'cash') -
    accountBalanceCents(baseRun.state.ledger, 'cash'),
  navDelta:
    navSnapshot(runWith(baseRun, capState)).navCents -
    navSnapshot(baseRun).navCents,
  invariantsOk,
};

console.log(JSON.stringify(out, null, 2));
