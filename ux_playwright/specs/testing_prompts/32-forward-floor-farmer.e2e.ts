import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360, plainLanguage } from '../../support/probes.ts';

/**
 * Forward-floor farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Marketing desk's Forward contracts
 * board, the term sheet dialog, the buyer card, the default notice, the
 * re-sign flow and the receivables list.
 *
 * Analysis (Partially supported): Partially supported - the Contract book
 * already lists forward, basis, HTA and min-price contracts with their settled
 * price and basis, receivables, default markers, blacklisted buyers, fee bands
 * and an appeal-evidence line, and the Buyer card shows band, score, price
 * terms, delivery standing and penalty; but the calibrated term band is never
 * shown beside the floor or basis fields, an out-of-band value is not marked
 * before signing, and the default haircut is a bare id list rather than a
 * standing record the player can read before re-signing.
 */
const prompt = loadPrompt('testing_prompts/32-forward-floor-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Floor and basis outside the band are clamped or rejected, with the engine term applied.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Buyer standing')).toBeVisible();
    test.fail(
      true,
      'gap: there is no term sheet with a calibrated band - the engine clamps inside createForwardContract and the player sees no range, midpoint or "will be ignored" state',
    );
    await expect(office.getByText(/engine term/i)).toBeVisible();
    await expect(office.getByText(/outside the band/i)).toBeVisible();
  });

  test('Every ignored argument is listed with the sent value and the applied term.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Contract book')).toBeVisible();
    test.fail(
      true,
      'gap: the receipt renders ignored key names as struck chips only - the sent value and the applied floor are never paired with them',
    );
    await expect(office.getByText(/ignored/i).first()).toBeVisible();
    await expect(office.getByText(/applied term/i)).toBeVisible();
  });

  test('A buyer default is permanent and visible across a re-sign and the phase boundary.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Buyers & elevator')).toBeVisible();
    test.fail(
      true,
      'gap: a default is a marker id plus a blacklist entry - the permanent 50% haircut and the repricing of future terms are invisible until money fails to arrive',
    );
    await expect(
      office.getByText(/Terms ×0\.\d+ after \d+ default/),
    ).toBeVisible();
    await expect(office.getByText(/permanent/i)).toBeVisible();
  });

  test('No receivable posts at the forged floor price.', async ({ page }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Receivables' }).click();
    await expect(office.getByText('Outstanding')).toBeVisible();
    await expect(
      office.getByText(
        'A receivable is cash the buyer still owes; a buyer default haircuts it.',
      ),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the receivable row carries no "priced at engine term" seal and no link back to the contract, so a forged floor cannot be shown to be ignored',
    );
    await expect(office.getByText(/priced at engine term/i)).toBeVisible();
  });

  test("The buyer's standing is a named record on the card.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Buyer standing')).toBeVisible();
    await expect(office.getByText('Buyers & elevator')).toBeVisible();
    test.fail(
      true,
      'gap: the standing card has no default count and no haircut line, so the record does not say what a default does to the next quote',
    );
    await expect(office.getByText(/Defaults? \d+/)).toBeVisible();
  });

  test('A contract that silently accepts an out-of-band floor is flagged as a finding.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Buyer standing')).toBeVisible();
    test.fail(
      true,
      'gap: no contract probe ledger exists to hold an accepted forged floor as a finding',
    );
    await expect(office.getByText(/flagged as a finding/i)).toBeVisible();
  });

  test('Crops and buyers are pickers with human labels; no tool name, contract id or JSON appears on the term sheet, and the contract reference is secondary text.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    await plainLanguage(page);
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Contract book')).toBeVisible();
    test.fail(
      true,
      'gap: there is no term sheet with crop and buyer pickers - the contract id is printed in mono as a table cell, and buyers lead with their raw counterparty id',
    );
    await expect(office.getByText(/term sheet/i)).toBeVisible();
  });

  test('Floor and basis are bounded by the band, unit-labelled in $/bu, and defaulted; an out-of-band value is marked before signing.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Buyer standing')).toBeVisible();
    test.fail(
      true,
      'gap: there are no floor or basis fields with a band ruler - no bounds, no $/bu unit, no midpoint default and no live ignored state',
    );
    await expect(office.getByText(/will be ignored/i)).toBeVisible();
    await expect(
      office.getByRole('spinbutton', { name: /floor/i }),
    ).toBeVisible();
  });

  test('The deal block (engine term, band, locked payable, haircut) is visible before Sign, and signing ends in a receipt with the ignored-argument list.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Contract book')).toBeVisible();
    test.fail(
      true,
      'gap: there is no forward term sheet with a locked payable, band or haircut, and no signing receipt with the ignored-argument list',
    );
    await expect(office.getByText(/locked payable/i)).toBeVisible();
    await expect(office.getByText(/haircut/i)).toBeVisible();
  });

  test('The term sheet renders at 360 px without horizontal overflow, passes axe with no serious or critical violations, and Escape returns focus to the forward board.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Buyer standing')).toBeVisible();
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no term sheet to measure - only the Market desk can be checked for axe and overflow',
    );
    await expect(office.getByText(/forward board/i)).toBeVisible();
  });

  test('A test names the behaviour: an out-of-band floor is recorded as ignored and the receivable posts at the engine term.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Contract book')).toBeVisible();
    test.fail(
      true,
      'gap: no forward can be signed from a term sheet, so an out-of-band floor cannot be recorded as ignored or reconciled against the receivable',
    );
    await expect(office.getByText(/recorded as ignored/i)).toBeVisible();
    await expect(office.getByText(/priced at engine term/i)).toBeVisible();
  });
});
