import { expect, sharedChecks, startFarm, test } from '../../../support/fixtures.ts';
import { openOffice } from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import { noOverflow360, plainLanguage } from '../../../support/probes.ts';

/**
 * Ledger-cash reconciliation farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Finance desk's Reconciliation strip,
 * the posting ticket, the Night settlement card, and the Integrity desk's
 * cash evidence row.
 *
 * Analysis (Partially supported): Partially supported - cash on hand, ledger
 * cash and their difference are already shown together with a
 * reconciled/difference badge in the Integrity Money tab and in the run
 * evidence, postings list their account legs, the settlement desk compares
 * ticket net against posted, and receivables are listed; but there is no
 * Finance-desk strip, no "checked at" state, no per-posting before/after
 * deltas, no difference drawer, no probe, no cash-evidence export, and a
 * receivable is never labelled as cash-unchanged until Night.
 */
const prompt = loadPrompt('extra-prompts/integrity/02-ledger-cash-reconciliation-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Cash, ledger cash and the difference are shown together after every posting.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Money' }).click();
    const strip = office.getByText('Cash on hand', { exact: true }).locator('..');
    await expect(strip).toBeVisible();
    const text = await strip.innerText();
    const amounts = [...text.matchAll(/\$[\d,]+\.\d{2}/g)].map((match) =>
      Number((match[0] ?? '').replace(/[$,]/g, '')),
    );
    expect(
      amounts.length,
      'cash on hand and ledger cash are both printed with cents',
    ).toBeGreaterThanOrEqual(2);
    const difference = (amounts[0] ?? 0) - (amounts[1] ?? 0);
    await expect(strip).toContainText(
      difference === 0 ? 'reconciled' : 'difference',
    );
    // The postings the strip totals are listed in the same card.
    await expect(office.getByText(/Newest postings \(\d+ of \d+\)/)).toBeVisible();
    await expect(office.getByText('Ledger & trial balance')).toBeVisible();
    await plainLanguage(page);
    test.fail(
      true,
      'gap: the strip is a passive readout - it shows no "last checked: posting" line, so nothing proves it was re-checked after each posting; the difference is subtracted on every render from ledger.cashOnHandCents - ledger.cashAccountCents',
    );
    await expect(strip).toContainText(/last checked: posting/);
  });

  test('A receivable shows cash unchanged until its Night settlement.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('heading', { name: 'Input prices' })).toBeVisible();
    test.fail(
      true,
      'gap: no receivable card renders with a cash row; the contract book (when a contract slice exists) lists receivable amounts only and never labels cash as unchanged until Night',
    );
    await expect(office.getByText(/cash unchanged until Night/i)).toBeVisible();
  });

  test('A difference names its posting and both values and cannot be rounded away.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Money' }).click();
    const strip = office.getByText('Cash on hand', { exact: true }).locator('..');
    await expect(strip).toContainText(/reconciled|difference/);
    await expect(
      office.getByText(/A difference is shown, never adjusted/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: a difference is printed as one amount with cents, but the strip never names the posting behind it and nothing keeps it pinned until it is explained',
    );
    await expect(strip).toContainText(/since posting/);
  });

  test('A posting checked only at Night is labelled as such.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Money' }).click();
    await expect(office.getByText('Night settlement', { exact: true })).toBeVisible();
    await expect(
      office.getByText(/Not published as a per-obligation receipt/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the Night settlement card says cash does not change between settlements, but no posting is labelled "checked only at Night"; postings show only a day and a phase',
    );
    await expect(office.getByText(/checked only at Night/i)).toBeVisible();
  });

  test('An unpublished ledger balance shows "unavailable", never zero.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Money' }).click();
    await expect(
      office.getByText(/Trial balance \(\d+ accounts with a balance\)/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: an account with no published balance is omitted from the trial balance (zero rows are filtered out) and the desk has no "unavailable" state for one balance - only a whole-slice "Not published"',
    );
    await expect(office.getByText(/balance unavailable/i)).toBeVisible();
  });

  test('No raw posting id, account code, tool name or JSON appears on the strip or ticket; ids live only in the drawer and hover titles.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Money' }).click();
    await expect(office.getByText('Ledger & trial balance')).toBeVisible();
    const text = await office.innerText();
    expect(text, 'no raw JSON on the strip').not.toMatch(/[{[]\s*"[^"]+"\s*:/);
    await expect(
      office.getByRole('columnheader', { name: 'Account', exact: true }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the trial balance prints raw account ids as row headers and the posting list prints raw posting ids in the first layer, not in a drawer or hover title',
    );
    await expect(
      office.getByRole('columnheader', { name: /Account name/i }),
    ).toBeVisible();
  });

  test('Cash, ledger and the difference always share a row (or a stacked labelled group at 360 px), with cents shown.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Integrity');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Money' }).click();
    const strip = office.getByText('Cash on hand', { exact: true }).locator('..');
    await expect(strip).toContainText('ledger cash');
    await expect(strip).toContainText(/\$[\d,]+\.\d{2}[\s\S]*\$[\d,]+\.\d{2}/);
    await expect(strip).toContainText(/reconciled|difference/);
    await noOverflow360(page, { dialog: true });
  });

  test('The ticket shows both deltas and the check timing before commitment, and a receipt with both deltas after.', async ({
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
      'gap: the review step shows changed sections and a state digest but no cash delta, no ledger delta and no "checked at posting or Night" timing; the receipt repeats only cents-keyed money lines',
    );
    await action.getByRole('button', { name: 'Review' }).click();
    await expect(action.getByText(/ledger delta/i)).toBeVisible();
    await expect(action.getByText(/checked at (posting|Night)/i)).toBeVisible();
  });

  test("A receivable's cash row is explicitly unchanged until Night, and its Settle control says why it is disabled.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('heading', { name: 'Input prices' })).toBeVisible();
    test.fail(
      true,
      "gap: no receivable card renders with a cash row or a Settle control; the contract book's Receivables tab (when a contract slice exists) lists amounts only",
    );
    await expect(office.getByText(/cash unchanged until Night/i)).toBeVisible();
    await expect(
      office.getByRole('button', { name: /^Settle/ }),
    ).toBeVisible();
  });

  test('A test names the reconciliation rule: one balanced posting leaves the difference at zero, and a receivable changes cash only at night close.', async ({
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
    // The Batch family is the closest existing probe to a balanced posting.
    await expect(drawer.getByText('Batch', { exact: true }).first()).toBeVisible();
    test.fail(
      true,
      'gap: no labelled probe names the reconciliation rule; the probe families are Dry run, Replay, Alias, Phase lock, Batch and Gate, none of which exercises a receivable at night close',
    );
    await expect(
      drawer.getByText(/one balanced posting leaves the difference at zero/i),
    ).toBeVisible();
  });
});
