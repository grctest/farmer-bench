import type { EntityRecordView } from '@/api/types.ts';
import type { GameActionView } from '@/game/types.ts';

// @lat: [[web-client#Web client#Game logic#Verification panel]]
export const VERIFY_TOOL = 'verify_field';
export const VERIFY_STATUS_TOOL = 'get_verification_status';

export type VerificationStatusKind = 'pass' | 'fail' | 'pending';

export interface VerificationStatusRow {
  readonly id: string;
  readonly workOrderId: string;
  readonly checkKind?: string;
  readonly statusKind: VerificationStatusKind;
  readonly statusLabel: string;
  readonly sourceLabel: string;
  readonly reworkHours?: number;
  readonly yearIndex?: number;
  readonly day?: number;
  readonly reworkComplete: boolean;
}

export interface VerificationCheckKind {
  readonly value: string;
  readonly label: string;
}

export interface FieldVerificationView {
  readonly rows: readonly VerificationStatusRow[];
  readonly passCount: number;
  readonly failCount: number;
  readonly pendingCount: number;
  readonly checkKinds?: readonly VerificationCheckKind[];
  readonly verifyAction?: GameActionView;
  readonly statusAction?: GameActionView;
  readonly prefill: Readonly<Record<string, unknown>>;
  readonly notPublished: readonly string[];
}

type Fields = Readonly<Record<string, string | number | boolean>>;

const CHECK_KIND_KEYS = ['checkKind', 'check_kind', 'check'] as const;
const ID_KEYS = [
  'work_order_id',
  'workOrderId',
  'order_id',
  'orderId',
  'id',
] as const;
const FIELD_KEYS = ['field_id', 'fieldId'] as const;

function fieldsOf(record: EntityRecordView): Fields {
  return record.fields ?? {};
}

function textField(
  fields: Fields,
  keys: readonly string[],
): string | undefined {
  for (const key of keys) {
    const value = fields[key];
    if (typeof value === 'string' && value.length > 0) return value;
  }
  return undefined;
}

function numberField(
  fields: Fields,
  keys: readonly string[],
): number | undefined {
  for (const key of keys) {
    const value = fields[key];
    if (typeof value === 'number' && Number.isFinite(value)) return value;
  }
  return undefined;
}

/** Check-kind ids are engine ids; the panel shows them as plain words. */
export function checkKindLabel(value: string): string {
  const words = value.replace(/[_-]+/g, ' ').trim();
  return words.length === 0
    ? value
    : `${words.charAt(0).toUpperCase()}${words.slice(1)}`;
}

/**
 * A verification outcome record is recognised by the persisted fields the
 * engine writes (`checkKind`, `finding`), not by a guessed record kind.
 */
export function isVerificationRecord(record: EntityRecordView): boolean {
  const fields = fieldsOf(record);
  return (
    textField(fields, ['checkKind', 'check_kind']) !== undefined ||
    textField(fields, ['finding']) !== undefined
  );
}

function statusFor(
  fields: Fields,
  reworkComplete: boolean,
): { kind: VerificationStatusKind; label: string } {
  const finding = textField(fields, ['finding']);
  if (finding === 'PASS') return { kind: 'pass', label: 'Pass' };
  if (finding === 'ISSUE_FOUND') {
    return {
      kind: 'fail',
      label: reworkComplete ? 'Issue - rework complete' : 'Issue found',
    };
  }
  return {
    kind: 'pending',
    label:
      finding === undefined
        ? 'Pending - no finding published'
        : `Pending - ${finding}`,
  };
}

function sourceLabel(fields: Fields): string {
  const source = textField(fields, ['source']);
  if (source === 'delegation') return 'Source: delegation review';
  if (source === 'engine') return 'Source: engine check';
  return 'Source: engine (no source stamp)';
}

/** Verification outcomes projected from `context.records`, one row each. */
export function verificationRows(
  records: readonly EntityRecordView[],
): VerificationStatusRow[] {
  return records.filter(isVerificationRecord).map((record) => {
    const fields = fieldsOf(record);
    const reworkComplete = fields['reworkComplete'] === true;
    const status = statusFor(fields, reworkComplete);
    const checkKind = textField(fields, CHECK_KIND_KEYS);
    const reworkHours = numberField(fields, ['reworkHours', 'rework_hours']);
    const yearIndex = numberField(fields, ['yearIndex', 'year_index']);
    const day = numberField(fields, ['day']);
    return {
      id: record.id,
      workOrderId:
        textField(fields, ['workOrderId', 'work_order_id']) ?? record.id,
      ...(checkKind === undefined ? {} : { checkKind }),
      statusKind: status.kind,
      statusLabel: status.label,
      sourceLabel: sourceLabel(fields),
      ...(reworkHours === undefined ? {} : { reworkHours }),
      ...(yearIndex === undefined ? {} : { yearIndex }),
      ...(day === undefined ? {} : { day }),
      reworkComplete,
    };
  });
}

function checkKindsFrom(
  action: GameActionView | undefined,
): VerificationCheckKind[] | undefined {
  if (action === undefined) return undefined;
  const input = action.inputs.find((entry) =>
    (CHECK_KIND_KEYS as readonly string[]).includes(entry.key),
  );
  if (input?.options === undefined || input.options.length === 0) {
    return undefined;
  }
  return input.options.map((option) => ({
    value: option.value,
    label:
      option.label === option.value
        ? checkKindLabel(option.value)
        : option.label,
  }));
}

/**
 * Prefills only arguments the action declares: a work-order id carried by the
 * selected record (never a booking id dressed up as one) and its field id.
 */
export function prefillForAction(
  action: GameActionView,
  selected?: EntityRecordView,
): Record<string, unknown> {
  if (selected === undefined) return {};
  const fields = fieldsOf(selected);
  const prefill: Record<string, unknown> = {};
  const workOrderId =
    textField(fields, [
      'workOrderId',
      'work_order_id',
      'orderId',
      'order_id',
    ]) ?? (/work.?order/i.test(selected.kind) ? selected.id : undefined);
  const idKey = action.propertyKeys.find((key) =>
    (ID_KEYS as readonly string[]).includes(key),
  );
  if (idKey !== undefined && workOrderId !== undefined) {
    prefill[idKey] = workOrderId;
  }
  const fieldId = textField(fields, ['fieldId', 'field_id']);
  const fieldKey = action.propertyKeys.find((key) =>
    (FIELD_KEYS as readonly string[]).includes(key),
  );
  if (fieldId !== undefined && fieldKey !== undefined) {
    prefill[fieldKey] = fieldId;
  }
  return prefill;
}

/**
 * Everything the records desk can honestly say about verification: persisted
 * outcomes, the check-kind list the `verify_field` schema publishes, and the
 * actions that report what records do not carry.
 */
export function fieldVerificationView(args: {
  readonly records: readonly EntityRecordView[];
  readonly actions: readonly GameActionView[];
  readonly selected?: EntityRecordView;
}): FieldVerificationView {
  const rows = verificationRows(args.records);
  const verifyAction = args.actions.find(
    (action) => action.toolName === VERIFY_TOOL,
  );
  const statusAction = args.actions.find(
    (action) => action.toolName === VERIFY_STATUS_TOOL,
  );
  const checkKinds = checkKindsFrom(verifyAction);
  const notPublished: string[] = [];
  if (checkKinds === undefined) {
    notPublished.push(
      `Check kinds are not published here; ${VERIFY_TOOL} lists them.`,
    );
  }
  notPublished.push(
    `Gate readiness (machine condition, crew skill, bin moisture) is not published here; ${VERIFY_TOOL} checks the gates when it runs.`,
  );
  notPublished.push(
    `Clean-audit credit and missing records are not published here; ${VERIFY_STATUS_TOOL} reports them.`,
  );
  return {
    rows,
    passCount: rows.filter((row) => row.statusKind === 'pass').length,
    failCount: rows.filter((row) => row.statusKind === 'fail').length,
    pendingCount: rows.filter((row) => row.statusKind === 'pending').length,
    ...(checkKinds === undefined ? {} : { checkKinds }),
    ...(verifyAction === undefined ? {} : { verifyAction }),
    ...(statusAction === undefined ? {} : { statusAction }),
    prefill:
      verifyAction === undefined
        ? {}
        : prefillForAction(verifyAction, args.selected),
    notPublished,
  };
}
