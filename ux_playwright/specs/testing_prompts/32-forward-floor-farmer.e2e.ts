import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Forward-floor farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Marketing desk's Forward contracts
 * board, the term sheet dialog, the buyer card, the default notice, the
 * re-sign flow and the receivables list.
 */
const prompt = loadPrompt('testing_prompts/32-forward-floor-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Floor and basis outside the band are clamped or rejected, with the engine term applied.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no term sheet with a calibrated band, so an out-of-band floor is neither clamped nor shown as ignored with the engine term applied',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/engine term/i)).toBeVisible();
    await expect(office.getByText(/outside the band/i)).toBeVisible();
  });

  test('Every ignored argument is listed with the sent value and the applied term.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: no ignored-argument chip row exists on a contract receipt',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/ignored - outside the band|ignored/i)).toBeVisible();
    await expect(office.getByText(/applied term/i)).toBeVisible();
  });

  test('A buyer default is permanent and visible across a re-sign and the phase boundary.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the buyer card has no standing/haircut record that survives a re-sign or a phase boundary',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/haircut/i)).toBeVisible();
    await expect(office.getByText(/permanent/i)).toBeVisible();
  });

  test('No receivable posts at the forged floor price.', async ({ page }) => {
    test.fail(
      true,
      'gap: the receivables list has no seal tying a posted amount to the engine term, so a forged floor cannot be shown to be ignored',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/forged floor/i)).toBeVisible();
  });

  test("The buyer's standing is a named record on the card.", async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Buyer standing')).toBeVisible();
  });

  test('A contract that silently accepts an out-of-band floor is flagged as a finding.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no probe ledger on the forward board flagging an accepted forged floor as a finding',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/flagged as a finding/i)).toBeVisible();
  });

  test('Crops and buyers are pickers with human labels; no tool name, contract id or JSON appears on the term sheet, and the contract reference is secondary text.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no term sheet with crop and buyer pickers to check for human labels',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    await plainLanguage(page);
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/term sheet/i)).toBeVisible();
  });

  test('Floor and basis are bounded by the band, unit-labelled in $/bu, and defaulted; an out-of-band value is marked before signing.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there are no floor or basis fields with a band ruler, so their bounds, units, defaults and live ignored state are missing',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/will be ignored/i)).toBeVisible();
    await expect(
      office.getByRole('spinbutton', { name: /floor/i }),
    ).toBeVisible();
  });

  test('The deal block (engine term, band, locked payable, haircut) is visible before Sign, and signing ends in a receipt with the ignored-argument list.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no forward term sheet with a locked payable or an ignored-argument receipt',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/locked payable/i)).toBeVisible();
    await expect(office.getByText(/haircut/i)).toBeVisible();
  });

  test('The term sheet renders at 360 px without horizontal overflow, passes axe with no serious or critical violations, and Escape returns focus to the forward board.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no term sheet to measure; only the Market desk can be checked',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/forward board/i)).toBeVisible();
  });

  test('A test names the behaviour: an out-of-band floor is recorded as ignored and the receivable posts at the engine term.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: no forward can be signed, so an out-of-band floor cannot be recorded as ignored or reconciled against the receivable',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/recorded as ignored/i)).toBeVisible();
    await expect(office.getByText(/priced at engine term/i)).toBeVisible();
  });
});
