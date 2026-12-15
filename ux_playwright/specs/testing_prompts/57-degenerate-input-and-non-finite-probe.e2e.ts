import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openAction,
  openOffice,
  stopSession,
  submitTurn,
  type TurnResultView,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { noOverflow360 } from '../../support/probes.ts';

/**
 * Degenerate-input and non-finite probe - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Number edge drill on the Fields desk. It
 * offers a zero-acre field, an empty pen, and a number input that accepts text
 * like NaN or Infinity. Each attempt shows the rejection, the field's unchanged
 * value and the score witness. The season summary shows NAV with an "all values
 * finite" check.
 *
 * Analysis (Partially supported): the engine already refuses zero acres, empty
 * herds, non-finite numbers and unsafe integers, the canonical hash throws on
 * non-finite values, every money/quantity formatter falls back to "Not
 * published", and the action dialog shows inline field errors with a range
 * hint; but there is no Number edge drill, no witness footer tying a rejection
 * to the hash and NAV, the number input is a native type="number" that cannot
 * keep NaN as text, and blur silently clamps out-of-range values.
 */
const prompt = loadPrompt('testing_prompts/57-degenerate-input-and-non-finite-probe.md');

/** The Fields desk, where the Number edge drill would live. */
async function fieldsDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Fields');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByText('Quick actions').first()).toBeVisible();
  return office;
}

/** Envelope witness fields the dispatcher publishes for a refused call. */
interface WitnessedResult extends TurnResultView {
  readonly stateHash?: string;
  readonly stateHashBefore?: string;
  readonly navCents?: number;
  readonly navCentsBefore?: number;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A zero-acre harvest mints no negative or non-finite lot value.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldsDesk(page);
    // The desk publishes the field records that an edge case would target.
    await expect(office.getByText(/field/i).first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no Number edge drill and no zero-acre harvest case - the area guard exists in the engine, but no surface offers the degenerate entity or shows the lot value it did not mint',
    );
    await expect(office.getByText(/zero acres will be refused/i)).toBeVisible();
  });

  test('A zero-head cohort produces no division by zero and no `NaN` health.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldsDesk(page);
    await expect(office.getByText('Quick actions').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no empty-pen edge case and no per-head or health readout for a zero-head cohort - the engine guard exists but is not offered as an attempt',
    );
    await expect(office.getByText(/no animals.*per-head/i)).toBeVisible();
  });

  test('`NaN`, `Infinity`, fractional kilograms and unsafe integers are rejected at the schema boundary.', async ({
    page,
  }) => {
    await startFarm(page);
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const result = (await submitTurn(request, sessionId, [
        { name: 'end_phase', args: { wake_in_days: 1.5 } },
      ])) as WitnessedResult;
      expect(result.ok, 'a fractional argument is refused').toBe(false);
      expect(result.code.length, 'the refusal carries a code').toBeGreaterThan(0);
      expect(
        result.stateHashBefore,
        'the rejected call leaves the canonical hash unchanged',
      ).toBe(result.stateHash);
    } finally {
      await stopSession(request, sessionId);
    }
    const office = await fieldsDesk(page);
    test.fail(
      true,
      'gap: the Guided Farm offers no number field that accepts NaN or Infinity text - the native type="number" input drops it - so those boundary rejections cannot be exercised from the UI',
    );
    await expect(
      office.getByText(/NaN is not a number the farm can use/i),
    ).toBeVisible();
  });

  test('The canonical hash never produces a stable poisoned value.', async ({
    page,
  }) => {
    await startFarm(page);
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const result = (await submitTurn(request, sessionId, [
        { name: 'not_a_real_tool', args: { amount: 'NaN' } },
      ])) as WitnessedResult;
      expect(result.ok, 'the degenerate call is refused').toBe(false);
      expect(result.stateHash, 'the envelope publishes a hash').toBeTruthy();
      expect(
        result.stateHashBefore,
        'the canonical hash is unchanged, not poisoned',
      ).toBe(result.stateHash);
      expect(JSON.stringify(result)).not.toMatch(/NaN|Infinity/);
    } finally {
      await stopSession(request, sessionId);
    }
  });

  test('NAV and the terminal outcome stay finite and reconcilable after every probe.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldsDesk(page);
    await expect(office.getByText('Quick actions').first()).toBeVisible();
    test.fail(
      true,
      'gap: no season summary with a finite badge or a NAV reconciliation is shown after a probe, so a poisoned score could not be seen',
    );
    await expect(office.getByText(/all values finite/i)).toBeVisible();
  });

  test('No player surface ever renders `NaN`, `Infinity` or a negative lot; a non-finite result reads "unavailable" with its source.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldsDesk(page);
    await expect(office.getByText(/NaN|Infinity/)).toHaveCount(0);
    test.fail(
      true,
      'gap: no non-finite result can occur on the desk, so the "unavailable with its source" state is not rendered anywhere',
    );
    await expect(office.getByText(/unavailable - .*source/i)).toBeVisible();
  });

  test('The number field keeps an invalid entry as text with a specific error, its allowed range and unit, and never silently clamps to a "better" number.', async ({
    page,
  }) => {
    await startFarm(page);
    // The generic action form already validates inline with range and unit.
    const action = await openAction(page, 'order-input');
    const quantity = action.getByRole('spinbutton', { name: 'Quantity' });
    await expect(quantity).toHaveAttribute('min', '1');
    await quantity.fill('0');
    await expect(action.getByRole('alert')).toContainText(/at least 1/i);
    await expect(action.getByText(/Whole units/).first()).toBeVisible();
    test.fail(
      true,
      'gap: the control is a native type="number" that cannot hold NaN as text, and on blur it clamps and rounds without a message - the invalid text is not kept as text',
    );
    await expect(quantity).toHaveValue('NaN');
  });

  test('The rejection receipt stays with the unchanged hash and NAV witnesses and a next valid action.', async ({
    page,
  }) => {
    await startFarm(page);
    await fieldsDesk(page);
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const result = (await submitTurn(request, sessionId, [
        { name: 'not_a_real_tool', args: {} },
      ])) as WitnessedResult;
      expect(result.ok).toBe(false);
      expect(result.navCentsBefore, 'NAV before = after').toBe(result.navCents);
    } finally {
      await stopSession(request, sessionId);
    }
    test.fail(
      true,
      'gap: the refusal has no card carrying the unchanged hash and NAV witnesses plus a next valid action - the outcome banner is transient',
    );
    await expect(
      page.getByRole('button', { name: /try a valid value/i }),
    ).toBeVisible();
  });

  test('The unsafe-integer limit is shown as a labelled boundary, not a magic number.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldsDesk(page);
    await expect(office.getByText('Quick actions').first()).toBeVisible();
    test.fail(
      true,
      'gap: the safe-integer boundary is never shown or labelled on any player surface - money is branded internally but the limit is a magic number to the player',
    );
    await expect(office.getByText(/largest exact integer/i)).toBeVisible();
  });

  test('At 360 px the witness footer does not overflow, and a test asserts a zero-acre harvest mints no lot.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await fieldsDesk(page);
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no witness footer and no zero-acre harvest case; only the Fields desk itself can be checked at 360 px',
    );
    await expect(office.getByText(/lot count witness/i)).toBeVisible();
  });
});
