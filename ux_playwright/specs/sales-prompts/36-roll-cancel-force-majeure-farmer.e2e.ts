import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Contract roll, cancel and force majeure - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Contracts portfolio; a contract card
 * with Roll, Cancel and Claim relief actions; the Fee preview dialog; the
 * claim evidence dialog.
 *
 * Analysis (Partially supported): roll, cancel and force-majeure relief are
 * real engine actions with priced outcomes, published fee bands and a
 * state-read evidence gate, and the contract book already renders each
 * contract with its window, remaining quantity and fee bands; but only Roll is
 * in the Guided Farm catalog, there is no three-option comparison or fee
 * preview, and the roll and cancel forms expose a fee field instead of showing
 * the published band read-only.
 */
const prompt = loadPrompt('sales-prompts/36-roll-cancel-force-majeure-farmer.md');

/** The farm office with the Market desk open. */
async function marketDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Market');
  return page.getByRole('dialog', { name: 'Farm office' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Roll, cancel and claim are each visible with a cost or evidence requirement before use.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Contract book' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: a contract card offers only "Contract terms" and the catalog has only "Roll a contract" - cancel and claim live in the Manual tool index, so the three escapes are never together',
    );
    await expect(
      office.getByRole('button', { name: 'Claim relief' }),
    ).toBeVisible();
  });

  test('Each action shows a preview of cash and contract state.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Contract book' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the dry run shows flat detail rows and the fee is an editable input - no preview presents cash-after and the new contract state as a labelled pair',
    );
    await expect(
      office.getByRole('region', { name: 'Fee preview' }),
    ).toBeVisible();
  });

  test('The fee charged matches the preview and appears on the receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Contract book' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the engine clamps the fee to the published band so preview and charge agree, but the receipt is a generic money-line list and no preview shows the exact fee to compare',
    );
    await expect(office.getByText(/fee charged/i)).toBeVisible();
  });

  test('A force-majeure claim without evidence is refused and lists what is needed.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(office.getByText(/Appeal evidence/)).toBeVisible();
    test.fail(
      true,
      'gap: the engine returns CLAIM_DENIED with the gate detail, but the banner is generic and there is no force-majeure dialog with an evidence checklist',
    );
    await expect(
      office.getByRole('region', { name: 'Force majeure claim' }),
    ).toBeVisible();
  });

  test('A claim with valid evidence grants relief and the contract state reflects it.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Contract book' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: a granted claim makes the contract relieved in the engine, but the card updates only after a refresh and no receipt states the change',
    );
    await expect(office.getByText(/relief granted/i)).toBeVisible();
  });

  test('Cancellation uses an engine buyback price the player cannot type.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Contract book' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the buyback is engine-priced from spot, but the cancel form still exposes a fee field that invites a typed value (the engine ignores an out-of-band override) and no buyback figure is shown read-only',
    );
    await expect(office.getByText(/buyback/i)).toBeVisible();
  });

  test('The player can compare the cost of all three options side by side.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Contract book' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no options drawer - the fee-band footer is a flat list, not a Roll/Cancel/Claim comparison with outcomes and "best when" guidance',
    );
    await expect(
      office.getByRole('region', { name: 'Options drawer' }),
    ).toBeVisible();
  });

  test('The result appears in the journal and inbox and links to the contract.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByRole('tab', { name: /^Journal/ }).click();
    const turns = page.getByRole('region', { name: /Journal turns/ });
    await expect(turns).toBeVisible();
    test.fail(
      true,
      'gap: no journal or inbox entry links a roll, cancel or claim result to its contract',
    );
    await expect(turns.getByRole('link', { name: /contract/i })).toBeVisible();
  });

  test('No raw tool name, event code or JSON appears on the contract card; event and evidence read as words.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Contract book' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: contract ids head each card in mono, the outcome banner prints raw keys and the code, and the tool index lists raw tool names - there is no event or evidence surface reading as words',
    );
    await expect(office.getByText('Weather record')).toBeVisible();
  });

  test("Roll dates are bounded to the contract's windows, fees are unit-labelled, and an unpublished fee is shown as missing and blocks Confirm.", async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Contract book' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the roll day is a plain 1-365 number with no window picker, and the fee is optional - the engine fills the published band, so there is no "fee not published" state to block Confirm',
    );
    await expect(office.getByText('fee not published')).toBeVisible();
  });

  test('The fee preview shows cash after and the new contract state before commitment, and each action ends on an in-dialog receipt.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Contract book' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: dry-run details are flat rows and the receipt says "Do another" with up to four money lines - no cash before/after, no new contract state and no "Back to contracts"',
    );
    await expect(
      office.getByRole('button', { name: 'Back to contracts' }),
    ).toBeVisible();
  });

  test('A test names the fee honesty: the fee charged equals the fee previewed, and a claim without matching evidence leaves the contract unchanged.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Contract book' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no player surface states or proves fee honesty, and no claim path exists to leave a contract unchanged - the engine tests cover it, the UI does not',
    );
    await expect(
      office.getByText(/fee charged equals the fee previewed/i),
    ).toBeVisible();
  });

  test('The dialog is axe-clean, has no horizontal overflow at 360 px, and returns focus to the contract card on Escape.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    await expect(
      office.getByRole('heading', { name: 'Contract book' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no options or claim dialog to close, so focus return to a contract card cannot happen',
    );
    await expect(
      office.getByRole('region', { name: 'Options drawer' }),
    ).toBeVisible();
  });
});
