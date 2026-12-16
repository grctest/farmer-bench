import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  openTray,
  stopSession,
  submitTurn,
  turnContext,
  type TurnResultView,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360, plainLanguage } from '../../support/probes.ts';

/**
 * Identity-preserved settlement - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Specialty contract card; an IP checklist
 * panel; a lot "conformance" badge; the settlement preview and receipt.
 *
 * Analysis (Partially supported): the Seed board already shows isolation,
 * refuge, off-type and cleanout values per seed lot with units and an honest
 * "consequence: Not published" line, and a specialty settlement posts through
 * the ordinary action receipt; but there is no IP contract card with a
 * four-gate checklist, no premium cap, no conformance badge and no fail-closed
 * settlement preview, so the player cannot see the premium decision before
 * committing.
 *
 * Results (prompt_results/agent-sales-readiness-v2/25-identity-preserved-settlement-farmer):
 * works with gaps; findings 2 high, 3 medium, 3 low - the failed-lot discount is
 * unreachable outside canola feed diversion (H1), the premium is per lot unit
 * with no unit guard outside flowers (H2), the malting response reports a
 * different figure than cash (M1), allMet folds a string into a boolean (M2),
 * gate evidence is not observable or persisted (M3), a caller discount is
 * dropped, sub-threshold isolation is persisted as success and the refuge gate
 * can apply when unasked (L1-L3).
 */
const prompt = loadPrompt('sales-prompts/25-identity-preserved-settlement-farmer.md');

/** The farm office with the Crops desk open, where the seed board lives. */
async function cropsDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Crops');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByText('Seed production').first()).toBeVisible();
  return office;
}

/** The payload one tool returned, as the dispatcher reports it. */
function detailsOf(result: TurnResultView, index = 0): Record<string, unknown> {
  return result.results[index]?.details ?? {};
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A player can see every gate, its requirement and their current value before signing.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    // The seed board is honest when it is empty.
    await expect(
      office.getByText(/No seed lots yet\. Plant an approved seed SKU/),
    ).toBeVisible();
    // Engine authority (stage 2): the whole specialty tool family is exposed.
    const { sessionId } = await createSession(page.request, { seed: '1' });
    try {
      const context = await turnContext(page.request, sessionId);
      const names = (context.tools ?? []).map((tool) => tool.name);
      expect(
        names,
        'sign, document, sample, isolation, terms and settle are all reachable',
      ).toEqual(
        expect.arrayContaining([
          'sign_specialty_contract',
          'file_specialty_document',
          'sample_lot',
          'record_isolation',
          'get_specialty_terms',
          'settle_specialty_contract',
        ]),
      );
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: there is no IP contract card with gate rows; with no seed lot the isolation, refuge, off-type and cleanout values are not even rendered; M3 also keeps gate evidence out of the observation until every lot is sampled',
    );
    await expect(office.getByText(/isolation distance/i)).toBeVisible();
  });

  test('Each gate blocks the premium when unmet, with the reason shown.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    test.fail(
      true,
      'gap: no gate row marks met or unmet, and the only breach sentence says the consequence is Not published - no gate is shown blocking a premium with its reason; M2 also lets allMet fold a cleanout string into a boolean AND',
    );
    await expect(office.getByText(/red gate/i)).toBeVisible();
  });

  test('The premium cap is displayed and enforced in the settlement preview.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    // The programme terms are readable, but the cap is a settlement constant
    // (500 c/bu) that neither the terms nor the preview publishes.
    const { sessionId } = await createSession(page.request, { seed: '1' });
    try {
      const terms = await submitTurn(page.request, sessionId, [
        { name: 'get_specialty_terms', args: { programmeId: 'ip_corn' } },
      ]);
      expect(terms.ok, `the terms should read: ${terms.code}`).toBe(true);
      expect(
        JSON.stringify(detailsOf(terms)),
        'the ip_corn programme is published',
      ).toContain('ip_corn');
      expect(
        detailsOf(terms)['capCentsPerBu'],
        'the premium cap is published with the terms',
      ).toBe(500);
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: the premium cap is not projected at all, so it is neither displayed nor clamped in a settlement preview',
    );
    await expect(office.getByText(/premium cap/i)).toBeVisible();
  });

  test('A failed gate produces a discount or rejection on the receipt, never the full premium.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    test.fail(
      true,
      'gap: there is no IP settlement receipt, and the seed ticket prints a premium estimate directly below a breach line - the fail-closed promise is broken; H1 leaves the documented failed-lot discount unreachable outside canola feed diversion',
    );
    await expect(office.getByText(/failed gate/i)).toBeVisible();
  });

  test('The settlement receipt explains which gate set the final price.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    test.fail(
      true,
      'gap: no settlement receipt attributes the final cents per bushel to a deciding gate - the receipt keeps at most four generic money lines; M1 can also report a malting settlementCents above the cash posted',
    );
    await expect(office.getByText(/deciding gate/i)).toBeVisible();
  });

  test('Cleanout evidence requires real logged hours; an empty log is shown as missing, not met.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    test.fail(
      true,
      'gap: no cleanout gate exists in the guided loop, so an empty log cannot be shown as missing rather than met',
    );
    await expect(office.getByText(/cleanout/i)).toBeVisible();
  });

  test('The player can fix a red gate before delivery and watch it turn green.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    test.fail(
      true,
      'gap: gate rows with a fix button or evidence control do not exist - isolation evidence can be filed only from a seed lot that this farm does not have; L2 also persists a sub-threshold isolation as a success',
    );
    await expect(office.getByRole('button', { name: /fix/i })).toBeVisible();
  });

  test('The result appears in the journal and inbox and links to the contract and lot.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Journal');
    await expect(page.getByText('Farm journal')).toBeVisible();
    test.fail(
      true,
      'gap: no IP settlement result is posted with links to the contract and the lot',
    );
    await expect(page.getByText(/links to the contract/i)).toBeVisible();
  });

  test('No raw tool name, gate id or JSON appears on the contract card; evidence ids live only in a disclosure.', async ({
    page,
  }) => {
    await startFarm(page);
    await cropsDesk(page);
    await plainLanguage(page);
    test.fail(
      true,
      'gap: there is no IP contract card, and no evidence-id disclosure convention is implemented anywhere',
    );
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/evidence ids/i)).toBeVisible();
  });

  test('Every gate number is bounded, carries its unit (hours, metres, percent, cents/bu) and is defaulted from the contract where safe.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    test.fail(
      true,
      'gap: no gate number inputs exist with units such as metres, percent or cents/bu, so none can be bounded or defaulted from a contract; H2 also prices the premium in the lot unit without a unit guard outside the flower programmes',
    );
    await expect(office.getByText(/cents\/bu/i)).toBeVisible();
  });

  test("Each gate row shows the requirement next to the player's current value before any fix is attempted.", async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    test.fail(
      true,
      'gap: no gate rows exist, so a requirement and the current value are never shown side by side',
    );
    await expect(office.getByText(/your value/i)).toBeVisible();
  });

  test('Settlement ends on an in-dialog receipt with a "Do another lot" action, and a test names the fail-closed behaviour: a red gate can never render a premium.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await cropsDesk(page);
    test.fail(
      true,
      'gap: the action receipt offers a generic "Do another" with no lot context, and no red gate ever hides the seeded premium estimate; L1 also drops a caller discount when the gates pass',
    );
    await expect(office.getByText(/Do another lot/i)).toBeVisible();
  });

  test('The settle dialog is axe-clean, has no horizontal overflow at 360 px, and returns focus to the gate row after Escape.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Market');
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no settle dialog or gate row; the office dialog has no Escape handler and no focus return to a row',
    );
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog', { name: 'Farm office' })).toBeHidden();
    await expect(
      page.getByRole('button', { name: 'Office', exact: true }),
    ).toBeFocused();
  });
});
