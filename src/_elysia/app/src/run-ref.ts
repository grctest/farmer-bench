import { isAbsolute, relative, resolve, sep } from 'node:path';
import type { UnknownRecord } from 'type-fest';

// @lat: [[operator-dashboard#Operator dashboard#Path safety and redaction#Run references]]
const MAX_SEGMENT_LENGTH = 128;
const MAX_RUN_REF_LENGTH = 1024;

export interface RunRefIdentity {
  readonly provider: string;
  readonly modelKey: string;
  readonly runId: string;
}

export function hasControlCharacters(value: string): boolean {
  for (const character of value) {
    const code = character.codePointAt(0) ?? 0;
    if (code < 0x20 || code === 0x7f) return true;
  }
  return false;
}

export function isValidSegment(segment: unknown): segment is string {
  return (
    typeof segment === 'string' &&
    segment.length > 0 &&
    segment.length <= MAX_SEGMENT_LENGTH &&
    segment.trim() === segment &&
    segment !== '.' &&
    segment !== '..' &&
    !segment.includes('/') &&
    !segment.includes('\\') &&
    !hasControlCharacters(segment)
  );
}

export function assertRunIdentity(value: unknown): RunRefIdentity {
  if (typeof value !== 'object' || value === null) {
    throw new RangeError('run identity must be an object');
  }
  const record = value as UnknownRecord;
  const keys = Object.keys(record);
  if (
    keys.length !== 3 ||
    !keys.includes('provider') ||
    !keys.includes('modelKey') ||
    !keys.includes('runId')
  ) {
    throw new RangeError('run identity must have provider, modelKey and runId');
  }
  const { provider, modelKey, runId } = record;
  if (
    !isValidSegment(provider) ||
    !isValidSegment(modelKey) ||
    !isValidSegment(runId)
  ) {
    throw new RangeError('run identity contains an invalid segment');
  }
  return { provider, modelKey, runId };
}

export function encodeRunRef(identity: RunRefIdentity): string {
  const validated = assertRunIdentity(identity);
  return Buffer.from(
    JSON.stringify({
      provider: validated.provider,
      modelKey: validated.modelKey,
      runId: validated.runId,
    }),
    'utf8',
  ).toString('base64url');
}

export function decodeRunRef(runRef: string): RunRefIdentity {
  if (runRef.length === 0 || runRef.length > MAX_RUN_REF_LENGTH) {
    throw new RangeError('invalid run reference length');
  }
  const decoded = Buffer.from(runRef, 'base64url').toString('utf8');
  let parsed: unknown;
  try {
    parsed = JSON.parse(decoded);
  } catch {
    throw new RangeError('run reference does not decode to JSON');
  }
  return assertRunIdentity(parsed);
}

export function assertContained(root: string, target: string): void {
  const resolvedRoot = resolve(root);
  const resolvedTarget = resolve(target);
  const pathFromRoot = relative(resolvedRoot, resolvedTarget);
  if (
    pathFromRoot.length === 0 ||
    pathFromRoot === '..' ||
    pathFromRoot.startsWith(`..${sep}`) ||
    isAbsolute(pathFromRoot)
  ) {
    throw new RangeError('path resolves outside the data directory');
  }
}
