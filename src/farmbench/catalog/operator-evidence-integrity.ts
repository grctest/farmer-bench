import { canonicalHash } from '../core/canonical.ts';
import { FarmBenchValidationError as CatalogError } from '../core/errors.ts';
import {
  OPERATOR_EVIDENCE_CONTENT_HASH,
  SOURCE_REGISTER,
  type SourceRecord,
} from './source-register.ts';

// @lat: [[catalog-domains#Catalog domains#Registers and realism data#Operator evidence content hash]]
export const OPERATOR_EVIDENCE_DEFAULT_FILE =
  'scripts/data/calibration-evidence.json';

export interface OperatorEvidenceIntegrity {
  readonly file: string;
  readonly expectedHash: string;
  readonly declaredHash: string | null;
  readonly matches: boolean;
  readonly verified: boolean;
  readonly reason: string;
}

export type OperatorEvidenceReader = (file: string) => string | Promise<string>;

async function defaultOperatorEvidenceReader(file: string): Promise<string> {
  return await Bun.file(file).text();
}

function detail(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function failure(
  file: string,
  expectedHash: string,
  declaredHash: string | null,
  reason: string,
): OperatorEvidenceIntegrity {
  return {
    file,
    expectedHash,
    declaredHash,
    matches: false,
    verified: false,
    reason,
  };
}

export function expectedOperatorContentHash(
  records: readonly SourceRecord[] = SOURCE_REGISTER,
): string {
  const operatorRows = records.filter(
    (record) => record.evidenceKind === 'operator-dataset',
  );
  if (operatorRows.length === 0) {
    throw new CatalogError('no operator-dataset rows are registered');
  }
  const hashes = new Set<string>();
  for (const record of operatorRows) {
    if (
      typeof record.contentHash !== 'string' ||
      record.contentHash.length === 0
    ) {
      throw new CatalogError(
        `operator row ${record.constantId} has no content hash`,
      );
    }
    hashes.add(record.contentHash);
  }
  if (hashes.size !== 1) {
    throw new CatalogError('operator evidence content hashes are inconsistent');
  }
  return [...hashes][0] ?? OPERATOR_EVIDENCE_CONTENT_HASH;
}

export async function verifyOperatorEvidenceIntegrity(
  reader: OperatorEvidenceReader = defaultOperatorEvidenceReader,
  records: readonly SourceRecord[] = SOURCE_REGISTER,
): Promise<OperatorEvidenceIntegrity> {
  const file = OPERATOR_EVIDENCE_DEFAULT_FILE;
  let expectedHash: string;
  try {
    expectedHash = expectedOperatorContentHash(records);
  } catch (error) {
    return failure(
      file,
      '',
      null,
      `operator register hash unavailable: ${detail(error)}`,
    );
  }
  let text: string;
  try {
    text = await reader(file);
  } catch (error) {
    return failure(
      file,
      expectedHash,
      null,
      `operator evidence file unreadable: ${detail(error)}`,
    );
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return failure(
      file,
      expectedHash,
      null,
      'operator evidence file is not valid JSON',
    );
  }
  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return failure(
      file,
      expectedHash,
      null,
      'operator evidence file must be a JSON object',
    );
  }
  const record = parsed as Readonly<Record<string, unknown>>;
  const declaredHash = record['contentHash'];
  const declared =
    typeof declaredHash === 'string' && declaredHash.length > 0
      ? declaredHash
      : null;
  if (
    record['evidenceKind'] !== undefined &&
    record['evidenceKind'] !== 'operator-dataset'
  ) {
    return failure(
      file,
      expectedHash,
      declared,
      'operator evidence kind is not operator-dataset',
    );
  }
  if (declared === null) {
    return failure(
      file,
      expectedHash,
      null,
      'operator evidence contentHash is missing or invalid',
    );
  }
  // The declared field is self-attested: an editor can change the data while
  // leaving the field intact. Recompute the digest of the canonical JSON body
  // excluding `contentHash` and require both values to equal the pin.
  let recomputedHash: string;
  try {
    const { contentHash: _declaredBodyHash, ...body } = record;
    void _declaredBodyHash;
    recomputedHash = canonicalHash(body);
  } catch (error) {
    return failure(
      file,
      expectedHash,
      declared,
      `operator evidence body cannot be canonically hashed: ${detail(error)}`,
    );
  }
  if (recomputedHash !== expectedHash) {
    return failure(
      file,
      expectedHash,
      declared,
      `operator evidence body hash mismatch: recomputed ${recomputedHash}, expected ${expectedHash}`,
    );
  }
  if (declared !== expectedHash) {
    return failure(
      file,
      expectedHash,
      declared,
      `operator evidence contentHash mismatch: declared ${declared}, expected ${expectedHash}`,
    );
  }
  return {
    file,
    expectedHash,
    declaredHash: declared,
    matches: true,
    verified: true,
    reason:
      'operator evidence body hash and declared contentHash both match the register',
  };
}
