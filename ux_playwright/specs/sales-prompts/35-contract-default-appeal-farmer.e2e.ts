import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  sessionDetail,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../support/probes.ts';

/**
 * Contract default and appeal - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Receivables card with a default banner;
 * a Default detail screen; an Appeal dialog; the buyer card's marker.
 *
 * Analysis (Partially supported): the Contract book already lists receivables,
 * blacklisted buyers, default markers and whether appeal evidence is ready,
 * the buyer card shows suspension and delivery standing, and the appeal is a
 * real gated engine action; but no screen shows the haircut or the collection
 * delay, the appeal is a generic one-field form with no evidence checklist or
 * restoration preview, and the marker change never lands on a receipt.
 *
 * Results (prompt_results/agent-sales-readiness-v2/35-contract-default-appeal-farmer):
 * not reachable end-to-end without injected state; findings 1 high, 4 medium,
 * 2 low - no production code writes the `buyer_default:` marker (Q35-01), the
 * collection delay is dead (Q35-02), the appeal is always granted (Q35-03), a
 * score-band blacklist has no appeal path (Q35-04) and seller shortfalls write
 * buyer-default counters (Q35-05).
 */
const prompt = loadPrompt('sales-prompts/35-contract-default-appeal-farmer.md');

/** The farm office with the Market desk open. */
async function marketDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Market');
  return page.getByRole('dialog', { name: 'Farm office' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A default shows the promised amount, recovered amount, haircut and delay.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await office.getByRole('tab', { name: 'Receivables' }).click();
    await expect(office.getByText('Outstanding')).toBeVisible();
    await expect(
      office.getByText(/A receivable is cash the buyer still owes/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the receivables tab shows contract, buyer, due day, amount and status but no default detail with recovered amount, the 50% haircut or the 30-day collection delay - both are engine constants never projected',
    );
    await expect(
      office.getByRole('region', { name: 'Default details' }),
    ).toBeVisible();
  });

  test('The blacklist marker is visible on the buyer and explains its effect.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(office.getByText(/Appeal evidence/)).toBeVisible();
    test.fail(
      true,
      'gap: a blacklist line only renders when a buyer is blacklisted, and no buyer card explains what the marker blocks for future offers',
    );
    await expect(office.getByText(/Blacklisted:/)).toBeVisible();
  });

  test('The appeal dialog lists the required evidence before submission.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(office.getByText(/Appeal evidence/)).toBeVisible();
    test.fail(
      true,
      'gap: the appeal is a generic form over appeal_contract_default with no evidence field at all - the only signal is the aggregate "Appeal evidence ready/missing" line in the book',
    );
    await expect(
      office.getByRole('region', { name: 'Appeal dialog' }),
    ).toBeVisible();
  });

  test('An appeal without evidence is refused with the missing items named.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(office.getByText(/Appeal evidence/)).toBeVisible();
    // Engine authority (stage 6): with no blacklist marker - and Q35-01 says
    // nothing in a real run writes one - the appeal is refused before the
    // evidence gate, costs nothing and changes nothing.
    const { sessionId } = await createSession(page.request);
    try {
      const before = await sessionDetail(page.request, sessionId);
      const cashBefore = before.context?.finance?.cashCents ?? 0;
      const refused = await submitTurn(page.request, sessionId, [
        { name: 'appeal_contract_default', args: { buyer: 'spot_elevator' } },
      ]);
      expect(refused.ok, 'an appeal with no default is refused').toBe(false);
      expect(refused.results[0]?.code).toBe('VALIDATION_ERROR');
      expect(refused.results[0]?.details?.['reason']).toBe(
        'buyer is not blacklisted',
      );
      const after = await sessionDetail(page.request, sessionId);
      expect(
        after.context?.finance?.cashCents ?? 0,
        'no filing fee is charged for an appeal that cannot proceed',
      ).toBe(cashBefore);
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: the engine returns APPEAL_DENIED with a reason and evidenceTool: file_force_majeure, but the banner shows the generic CLAIM_DENIED/code text and no appeal can be filed from the UI to name the missing items',
    );
    await expect(office.getByText('Missing evidence')).toBeVisible();
  });

  test('An appeal with evidence changes the marker and the related state, and the receipt says what changed.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(office.getByText(/Appeal evidence/)).toBeVisible();
    test.fail(
      true,
      'gap: a granted appeal clears the marker and restores standing in the engine, but the generic receipt shows money lines only and the marker change appears only when the book refreshes',
    );
    await expect(
      office.getByRole('region', { name: 'Appeal verdict' }),
    ).toBeVisible();
  });

  test('The player can always see whether a buyer is blacklisted before contracting.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Contract book' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: blacklist state is a conditional line in the contract book only - the buyer board marks suspended buyers but the signing buyer picker labels counterparties with ids and no marker, and there is no "exclude blacklisted" filter',
    );
    await expect(
      office.getByRole('region', { name: 'Buyer directory' }),
    ).toBeVisible();
  });

  test('The default history stays inspectable after resolution.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Contract book' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no default timeline or per-attempt record - markers are bare contract ids joined into one sentence, and refused appeals stay visible nowhere',
    );
    await expect(
      office.getByRole('region', { name: 'Default history' }),
    ).toBeVisible();
  });

  test('The result appears in the journal and inbox and links to the receivable and buyer.', async ({
    page,
  }) => {
    await startFarm(page);
    await page.getByRole('tab', { name: /^Journal/ }).click();
    const turns = page.getByRole('region', { name: /Journal turns/ });
    await expect(turns).toBeVisible();
    test.fail(
      true,
      'gap: no journal or inbox entry links a default result to its receivable and buyer',
    );
    await expect(turns.getByRole('link', { name: /receivable/i })).toBeVisible();
  });

  test('No raw receivable id, marker code or JSON appears on the default screen; ids are confined to a disclosure.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(
      office.getByRole('heading', { name: 'Contract book' }),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no default screen, and the contract book prints raw contract ids in mono headings with default markers joined as raw ids and no disclosure around them',
    );
    await expect(office.getByRole('button', { name: /show ids/i })).toBeVisible();
  });

  test('Amounts, dates and delays are unit-labelled and tabular, and the expected collection is marked as an estimate until posted.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await office.getByRole('tab', { name: 'Receivables' }).click();
    await expect(office.getByText('Outstanding')).toBeVisible();
    await expect(
      office.getByText(/A receivable is cash the buyer still owes/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no expected collection is shown at all - the receivable keeps its full amount until the haircut posts, so there is nothing marked as an estimate',
    );
    await expect(office.getByText('(estimate)')).toBeVisible();
  });

  test('The pre-appeal panel shows what clearing would and would not restore before submission.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(office.getByText(/Appeal evidence/)).toBeVisible();
    test.fail(
      true,
      'gap: nothing previews the effect of clearing - the appeal form\'s dry run returns aggregate standing/blacklist fields as flat rows at best, and the permanent haircut is never distinguished from the marker',
    );
    await expect(office.getByText(/would not restore/i)).toBeVisible();
  });

  test('The verdict ends on an in-dialog receipt, and a test names the gate: an appeal without the required evidence is refused and the marker is unchanged.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await expect(office.getByText(/Appeal evidence/)).toBeVisible();
    test.fail(
      true,
      'gap: the generic receipt names no marker state and no standing before/after, and no surface states the gate that a refused appeal leaves the marker unchanged',
    );
    await expect(office.getByText(/marker is unchanged/i)).toBeVisible();
  });

  test('The appeal dialog is axe-clean, has no horizontal overflow at 360 px, and checklist statuses are words with focus returning to the default screen on Escape.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await marketDesk(page);
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    await expect(office.getByText(/Appeal evidence/)).toBeVisible();
    test.fail(
      true,
      'gap: there is no appeal dialog, no evidence checklist with Provided/Missing words, and no focus-return behaviour to verify',
    );
    await expect(
      office.getByRole('region', { name: 'Appeal dialog' }),
    ).toBeVisible();
  });
});
