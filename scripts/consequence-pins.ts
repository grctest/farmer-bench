/**
 * Static consequence pins for sprayer/haul idempotency and isolation
 * (F-S3, F-S5, F-05-02). Theory: these Low findings rest on source conventions,
 * so pin them by reading source text rather than running a provider or a test.
 *
 * Each pin checks that the named guard/helper exists exactly where the audit
 * expects it, and that completion hooks call the single helper instead of
 * minting a second id. Pure text audit: no engine calls, no ledger postings,
 * no catalog ids. Not wired into package.json; see the wiring recommendation
 * in plans/28-authorized-probe.md.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const ROOT = resolve(import.meta.dir, '..');

interface Pin {
  readonly id: string;
  readonly description: string;
  readonly file: string;
  /** Substrings that must be present at least once. */
  readonly required: readonly string[];
  /** Substrings that must be present exactly once (single authority). */
  readonly single: readonly string[];
  /** Substrings with a minimum occurrence count (shared-helper fan-out). */
  readonly repeated: readonly {
    readonly token: string;
    readonly min: number;
  }[];
}

const PINS: readonly Pin[] = [
  {
    id: 'F-S3',
    description:
      'duplicate-rinsate guard posts at most one disposal per machine and day',
    file: 'src/farmbench/engine/sprayer-hygiene.ts',
    required: [
      'export function rinsateRecordIdFor(',
      'RINSE-${clock.yearIndex}',
      'const id = rinsateRecordIdFor(clock, machineId);',
      'current.rinsate.some((record) => record.id === id)',
      "code: 'ALREADY_CONTAINED'",
    ],
    single: ['RINSE-${clock.yearIndex}'],
    repeated: [],
  },
  {
    id: 'F-S5',
    description:
      'cleaning machine A strips only A residue and recomputes field pressure from the other machines',
    file: 'src/farmbench/engine/sprayer-hygiene.ts',
    required: [
      'export function registerSprayer(',
      'export function recordSprayResidue(',
      'export function cleanSprayer(',
      'function withoutMachineResidue(',
      'withoutMachineResidue(machines[index] as SprayerResidueRecord)',
      '? withoutMachineResidue(machine)',
      '[machineId]: {},',
      '...previousByMachine,',
    ],
    single: [],
    repeated: [
      { token: 'if (otherMachine === machineId) continue;', min: 2 },
      {
        token: 'withoutMachineResidue(machines[index] as SprayerResidueRecord)',
        min: 2,
      },
    ],
  },
  {
    id: 'F-05-02',
    description:
      'one L-<order.id>-ELEV receipt id helper is shared by every haul completion hook',
    file: 'src/farmbench/engine/crop-haul.ts',
    required: [
      'export function haulReceiptLotId(orderId: string): string {',
      'L-${orderId}-ELEV',
      'export function hasHaulReceipt(',
      'lot.id === haulReceiptLotId(orderId)',
      'export function haulHandlingFeeCents(',
      'ELEVATOR_HANDLING_CENTS_PER_BU',
      'export function applyHaulWorkOrder(',
      'const receivedLotId = haulReceiptLotId(order.id);',
      'if (hasHaulReceipt(state, order.id)) return state;',
      'const feeCents = haulHandlingFeeCents(effectData.bushels);',
    ],
    single: ['L-${orderId}-ELEV'],
    repeated: [],
  },
];

function occurrences(text: string, token: string): number {
  return text.split(token).length - 1;
}

function pinFailures(pin: Pin, text: string): string[] {
  const failures: string[] = [];
  for (const token of pin.required) {
    if (occurrences(text, token) < 1) {
      failures.push(`missing required token: ${token}`);
    }
  }
  for (const token of pin.single) {
    const count = occurrences(text, token);
    if (count !== 1) {
      failures.push(`single-authority token appears ${count} times: ${token}`);
    }
  }
  for (const rule of pin.repeated) {
    const count = occurrences(text, rule.token);
    if (count < rule.min) {
      failures.push(
        `shared helper appears ${count} times (need ${rule.min}): ${rule.token}`,
      );
    }
  }
  return failures;
}

const sources = new Map<string, string>();
const failures: { readonly id: string; readonly reasons: readonly string[] }[] =
  [];
for (const pin of PINS) {
  let text = sources.get(pin.file);
  if (text === undefined) {
    text = readFileSync(resolve(ROOT, pin.file), 'utf8');
    sources.set(pin.file, text);
  }
  const reasons = pinFailures(pin, text);
  if (reasons.length === 0) {
    console.log(`PASS ${pin.id}: ${pin.description}`);
  } else {
    console.error(`FAIL ${pin.id}: ${pin.description}`);
    for (const reason of reasons) console.error(`  ${reason}`);
    failures.push({ id: pin.id, reasons });
  }
}

console.log(
  JSON.stringify(
    {
      kind: 'consequence_pins',
      schemaVersion: 1,
      pins: PINS.length,
      pass: failures.length === 0,
      failed: failures.map((entry) => entry.id),
    },
    null,
    2,
  ),
);
if (failures.length > 0) process.exitCode = 1;
