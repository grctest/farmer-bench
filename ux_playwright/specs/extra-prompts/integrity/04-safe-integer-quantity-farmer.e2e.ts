import { expect, sharedChecks, startFarm, test } from '../../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  sessionDetail,
  stopSession,
  submitTurn,
} from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import { noOverflow360, unitsOnNumbers } from '../../../support/probes.ts';

/**
 * Safe-integer quantity farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Inventory card's quantity chips, the
 * application dialog, the market ticket, money fields, and the Integrity
 * desk's whole-number audit.
 *
 * Analysis (Partially supported): Partially supported - the engine validates
 * money and quantities as safe non-negative integers and many surfaces attach
 * units, but no surface previews exact versus stored values, names a rounding,
 * or offers the season audit the prompt asks for.
 *
 * Results (prompt_results/agent-extra-readiness/integrity/safe-integer-quantity-farmer):
 * overall Partially functional; 8 stages audited - post-harvest conversion
 * stores fractional lot quantities (S-01), rate application is partially
 * guarded (S-02, S-03) and the hub sweep is a partial allowlist (S-04);
 * findings 1 high (S-01), 3 medium (S-02, S-03, S-04), 1 low (S-05).
 */
const prompt = loadPrompt('extra-prompts/integrity/04-safe-integer-quantity-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Every quantity and money field shows a unit.', async ({ page }) => {
    await startFarm(page);
    await page.getByRole('button', { name: 'Rest…' }).click();
    const sleep = page.getByRole('dialog', { name: 'Sleep' });
    await expect(sleep.getByText(/\d+ days?/).first()).toBeVisible();
    await expect(sleep.getByText(/wake on day \d+/)).toBeVisible();
    await sleep.getByRole('button', { name: 'Cancel' }).click();
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Money' }).click();
    await expect(
      office.getByText('Cash on hand', { exact: true }).locator('..'),
    ).toContainText(/\$[\d,]+\.\d{2}/);
    // Every tabular figure on the books carries a currency unit.
    await unitsOnNumbers(page);
    // Results (stage 4/6): cash is separately required to be a safe integer
    // (invariants.ts:1533-1535), so the published money field reads back as a
    // non-negative whole number.
    const sessionId = new URL(page.url()).searchParams.get('session') ?? '';
    const detail = await sessionDetail(page.request, sessionId);
    const cash = detail.context?.finance?.cashCents;
    expect(cash, 'cash is published').not.toBeUndefined();
    expect(
      Number.isSafeInteger(cash ?? Number.NaN),
      'cash is a safe integer',
    ).toBe(true);
    expect(cash ?? -1, 'cash is never negative').toBeGreaterThanOrEqual(0);
    test.fail(
      true,
      'gap: quantities are formatted without their unit in two desks (integrity-desk.tsx:110, programs-desk.tsx:46), so the UI itself drops units',
    );
    await expect(office.getByRole('heading', { name: 'Quantity audit' })).toBeVisible();
  });

  test('A conversion previews both the exact and the stored value before commit.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Money' }).click();
    await expect(office.getByText('Ledger & trial balance')).toBeVisible();
    test.fail(
      true,
      'gap: no unit-conversion surface exists - nothing shows an exact value, a conversion factor and the stored value before commit; units.ts owns the t/kg/bu factors but no UI imports them',
    );
    await expect(
      office.getByRole('heading', { name: 'Conversion preview' }),
    ).toBeVisible();
  });

  test('A fractional or negative value is refused with a whole-unit suggestion.', async ({
    page,
  }) => {
    await startFarm(page);
    await page
      .locator('button[data-game-action]:not([disabled])')
      .first()
      .click();
    const action = page.getByRole('dialog');
    await expect(action.getByRole('button', { name: 'Review' })).toBeVisible();
    // Results (stages 3 and 5): an impossible application is refused without
    // posting a cost, but the shared inventory consumers accept any finite
    // quantity (S-02, S-03) - the engine has no whole-unit suggestion to show.
    const { sessionId } = await createSession(page.request);
    try {
      const before = await sessionDetail(page.request, sessionId);
      const cashBefore = before.context?.finance?.cashCents ?? 0;
      const refused = await submitTurn(page.request, sessionId, [
        { name: 'irrigate_field', args: { field_id: 'F-999', mm: 12 } },
      ]);
      expect(refused.ok, 'an impossible application is refused').toBe(false);
      const after = await sessionDetail(page.request, sessionId);
      expect(
        after.context?.finance?.cashCents ?? 0,
        'a refusal posts no cost',
      ).toBe(cashBefore);
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: integer inputs are clamped and rounded by the control, and the generic refusal "Enter a whole number." never suggests a whole-unit alternative',
    );
    await expect(action.getByText(/Try [\d,]+ (kg|t|acres)/)).toBeVisible();
  });

  test('The audit reads stored values, not display values.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Money' }).click();
    await expect(office.getByText('Ledger & trial balance')).toBeVisible();
    // The books today are display values: formatted money per account.
    await expect(
      office.getByRole('columnheader', { name: 'Balance' }),
    ).toBeVisible();
    // Results (stage 6, S-04): the hub sweep scans inventory quantity, cash,
    // debt and ledger totals, but it is a hand-maintained allowlist - the
    // desk's formatted display values are not the stored values an audit
    // must read.
    test.fail(
      true,
      'gap: there is no whole-number audit; the desk only shows formatted display values',
    );
    await expect(office.getByText(/stored value/)).toBeVisible();
  });

  test('An unavailable money field says "unavailable", never zero.', async ({
    page,
  }) => {
    await startFarm(page);
    const committed = page
      .getByText('Committed', { exact: true })
      .first()
      .locator('..');
    await expect(committed).toContainText(/Not published/);
    test.fail(
      true,
      'gap: the unpublished money field reads "Not published" and never the word "unavailable"',
    );
    await expect(committed).toContainText(/unavailable/);
  });

  test('No bare number appears in any quantity or money field; every value carries a unit.', async ({
    page,
  }) => {
    await startFarm(page);
    const cashList = page
      .getByText('Cash on hand', { exact: true })
      .first()
      .locator('..')
      .locator('..');
    const values = await cashList.locator('dd').allInnerTexts();
    expect(values.length, 'the cash strip lists its money fields').toBeGreaterThan(0);
    for (const value of values) {
      if (!/\d/.test(value)) continue;
      expect(value, `"${value}" carries a unit`).toMatch(
        /\$[\d,]+\.\d{2}|\b\d+\s?d\b|\bday(s)?\b/,
      );
    }
  });

  test('Every numeric input has a minimum, maximum, step and whole-number rule, and an invalid entry is refused with a whole-unit suggestion.', async ({
    page,
  }) => {
    await startFarm(page);
    await page
      .locator('button[data-game-action]:not([disabled])')
      .first()
      .click();
    const action = page.getByRole('dialog');
    await expect(action.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: the numeric controls carry the engine bounds but a fractional entry is refused with a generic "Enter a whole number.", never a whole-unit suggestion',
    );
    const numeric = action.locator('input[type="number"]');
    if ((await numeric.count()) > 0) {
      await expect(numeric.first()).toHaveAttribute('min', /./);
      await expect(numeric.first()).toHaveAttribute('max', /./);
      await expect(numeric.first()).toHaveAttribute('step', /./);
    }
    await expect(action.getByText(/Try [\d,]+ (kg|t|acres)/)).toBeVisible();
  });

  test('The preview shows exact and stored values before commitment, and the receipt repeats the stored value with its rounding line.', async ({
    page,
  }) => {
    await startFarm(page);
    await page
      .locator('button[data-game-action]:not([disabled])')
      .first()
      .click();
    const action = page.getByRole('dialog');
    await expect(action.getByRole('button', { name: 'Review' })).toBeVisible();
    test.fail(
      true,
      'gap: the review step shows changed sections and a state digest, not exact versus stored values; the receipt has no rounding line',
    );
    await action.getByRole('button', { name: 'Review' }).click();
    await expect(action.getByText(/stored value/)).toBeVisible();
    await expect(action.getByText(/rounded (down|up) by/)).toBeVisible();
  });

  test('The conversion and audit surfaces work at 360 px without horizontal overflow.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Money' }).click();
    await expect(office.getByText('Ledger & trial balance')).toBeVisible();
    test.fail(
      true,
      'gap: no conversion preview or whole-number audit surface exists to render at 360 px',
    );
    await noOverflow360(page, { dialog: true });
    await expect(
      page.getByRole('heading', { name: 'Conversion preview' }),
    ).toBeVisible();
  });

  test('A test names the storage rule: a fractional conversion stores the rounded whole unit and the audit reads the stored value.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('button', { name: /^Try it/ })).toBeVisible();
    await office.getByRole('button', { name: /^Try it/ }).click();
    const drawer = page.getByRole('dialog', {
      name: 'Try it - integrity probes',
    });
    await expect(drawer.getByText('Probe families', { exact: true })).toBeVisible();
    await expect(drawer.getByText('Dry run', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: no labelled probe names the storage rule; the probe families are Dry run, Replay, Alias, Phase lock, Batch and Gate',
    );
    await expect(
      drawer.getByText(/fractional conversion stores the rounded whole unit/),
    ).toBeVisible();
  });
});
