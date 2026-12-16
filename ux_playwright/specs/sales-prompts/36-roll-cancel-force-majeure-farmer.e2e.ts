import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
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
 *
 * Results (prompt_results/agent-sales-readiness-v2/36-roll-cancel-force-majeure-farmer):
 * functional with material defects; findings 1 high, 4 medium, 2 low - rolling
 * a min-price contract overwrites its floor with spot (R36-01), the roll
 * re-prices at spot not the delivery-day quote (R36-02), a roll can move
 * delivery earlier (R36-03), one filing relieves the whole farm (R36-04) and
 * the relief fee is deferred with no payable (R36-05).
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
    // Engine authority (stage 6): caller evidence booleans are ignored and a
    // claim with no recorded event is denied, leaving the contract in force.
    const { sessionId } = await createSession(page.request);
    try {
      const signed = await submitTurn(page.request, sessionId, [
        {
          name: 'sign_marketing_contract',
          args: {
            crop: 'corn',
            buyer: 'spot_elevator',
            type: 'forward',
            quantity: 100,
            deliveryDay: 5,
            deliverySlot: 'morning',
          },
        },
      ]);
      expect(signed.ok, 'a forward contract signs').toBe(true);
      const contractId = signed.results[0]?.details?.['id'];
      expect(typeof contractId).toBe('string');
      const claim = await submitTurn(page.request, sessionId, [
        {
          name: 'claim_force_majeure',
          args: {
            contractId,
            filed: true,
            inspectorSignoff: true,
            weatherRecord: true,
          },
        },
      ]);
      expect(claim.ok, 'a claim without recorded evidence is denied').toBe(
        false,
      );
      expect(claim.results[0]?.code).toBe('CLAIM_DENIED');
      expect(
        claim.results[0]?.ignoredArgs,
        'caller evidence booleans are ignored, not trusted',
      ).toEqual(['filed', 'inspectorSignoff', 'weatherRecord']);
      expect(claim.results[0]?.details?.['detail']).toEqual(expect.any(String));
    } finally {
      await stopSession(page.request, sessionId);
    }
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
    // Engine authority (stage 4): a roll must move delivery later. R36-03
    // records that the tool only validates 1..365, so today an earlier day is
    // accepted and charged.
    const { sessionId } = await createSession(page.request);
    try {
      const signed = await submitTurn(page.request, sessionId, [
        {
          name: 'sign_marketing_contract',
          args: {
            crop: 'corn',
            buyer: 'spot_elevator',
            type: 'forward',
            quantity: 100,
            deliveryDay: 5,
            deliverySlot: 'morning',
          },
        },
      ]);
      expect(signed.ok, 'a forward contract signs').toBe(true);
      const contractId = signed.results[0]?.details?.['id'];
      const roll = await submitTurn(page.request, sessionId, [
        {
          name: 'roll_forward_contract',
          args: { contractId, deliveryDay: 1 },
        },
      ]);
      test.fail(
        true,
        'gap: R36-03 - the roll accepts the current or an earlier delivery day (only 1..365 is validated), so an agent can accelerate the shortfall clock while paying a roll fee',
      );
      expect(roll.ok, 'an earlier delivery day is refused').toBe(false);
      expect(roll.results[0]?.code).toBe('VALIDATION_ERROR');
    } finally {
      await stopSession(page.request, sessionId);
    }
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
