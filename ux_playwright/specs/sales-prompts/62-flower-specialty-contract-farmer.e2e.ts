import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openAction,
  openOffice,
  openTray,
  sessionDetail,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noEngineIds,
  noOverflow360,
} from '../../support/probes.ts';

/**
 * Recurring florist contracts - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Contracts inbox card; an active Contract
 * detail screen; deadline suggestion cards; sign, slot-booking and documents
 * dialogs; in-dialog receipts for signing and delivering.
 *
 * Analysis (Not supported): the engine already defines a recurring florist
 * bunch programme with a per-bunch premium, a per-bunch shortfall charge,
 * morning and afternoon slots, four required documents and bunch-unit
 * settlement, but the dashboard never shows an offer or those terms, the one
 * specialty ticket surface is the seed board that filters the florist
 * programme out, and signing, filing documents, booking a slot and delivering
 * exist only as raw tools reached through the Manual tool index.
 *
 * Results (prompt_results/agent-sales-readiness-v2/62-flower-specialty-contract-farmer):
 * fail - not agent-ready; findings 4 high, 4 medium, 3 low - a premium is paid
 * with no signed contract (F62-01), the booked slot and due day never gate
 * settlement (F62-02), the `SPEC-DELIVERY-` booking leaks and is never priced
 * (F62-03), a completely missed delivery charges nothing and nothing renews
 * (F62-04); committed quantity is caller-optional (F62-05), variety is not
 * locked (F62-06), documents are checkboxes (F62-07), shortfall is capped
 * (F62-08), the cleanout gate is a truthy string (F62-09), there is no
 * contract-status read (F62-10) and the crop guide hides the programme (F62-11).
 */
const prompt = loadPrompt('sales-prompts/62-flower-specialty-contract-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can read an offer, sign, book a slot and deliver without reading JSON or a tool name.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The seed ticket surface is the only contract reading, and the deliver
    // action exists with two raw fields.
    await expect(office.getByText('Seed production').first()).toBeVisible();
    const action = await openAction(page, 'settle-specialty');
    await expect(action.getByLabel('Contract')).toBeVisible();
    await expect(action.getByLabel('Lot')).toBeVisible();
    test.fail(
      true,
      'gap: F62-01 (High) - there is no offer list; the player must already know the programme id florist_recurring to sign, no screen renders its terms, and a sampled lot can claim the premium with no signed contract at all',
    );
    await expect(action.getByText(/florist standing order/i)).toBeVisible();
  });

  test('The premium and shortfall penalty are shown before signing.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'settle-specialty');
    // The delivery form shows neither the premium nor the shortfall rate.
    await expect(action.getByText(/premium/i)).toHaveCount(0);
    await expect(action.getByText(/shortfall/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: the per-bunch premium and the shortfall rate exist only in the engine terms table - no card, preview or meter shows them before signing',
    );
    await expect(action.getByText(/premium/i)).toBeVisible();
    await expect(action.getByText(/shortfall/i)).toBeVisible();
  });

  test('Required documents and variety identity are visible on the contract and on the delivery lot.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'settle-specialty');
    // The lot picker is a free-text id with no variety badge.
    await expect(action.getByText(/document|variety/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: F62-06 (Medium) and F62-07 (Medium) - the four required documents (grade certificate, variety record, delivery slot, cool holding log) and the contracted variety are never rendered, and the lot picker carries no variety identity; filed documents are plain strings, not evidence',
    );
    await expect(action.getByText(/document/i)).toBeVisible();
    await expect(action.getByText(/variety/i)).toBeVisible();
  });

  test('A wrong-variety or missing-document delivery is refused with the enabling action.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'settle-specialty');
    await action.getByRole('button', { name: 'Review' }).click();
    await action.getByRole('button', { name: /^(Do it|Run check)$/ }).click();
    // The refusal is a code in the receipt, with no card naming the gate.
    await expect(
      action.getByText(/That did not go through|That is done|not found/i),
    ).toBeVisible();
    test.fail(
      true,
      'gap: a wrong-variety or missing-document refusal arrives as a code with no "Choose a matching lot" or "File document" enabling action',
    );
    await expect(action.getByText(/choose a matching lot|file document/i)).toBeVisible();
  });

  test('A missed slot posts a visible shortfall charge and appears in the journal.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Journal');
    // The specialty deadline reaches the journal's deadlines tab...
    await page.getByRole('button', { name: /^deadlines/ }).click();
    await expect(
      page.getByRole('region', { name: /Journal deadlines/ }),
    ).toBeVisible();
    // ...but the shortfall charge is never posted as a visible line.
    test.fail(
      true,
      'gap: F62-02 (High) and F62-04 (High) - the booked slot and due day never gate settlement, a completely missed delivery charges nothing, and the delivered-versus-required meter is not projected; only a deadline appears, with no amount posted',
    );
    await expect(page.getByText(/shortfall/i).first()).toBeVisible();
  });

  test('The contract can be cancelled with a penalty preview.', async ({ page }) => {
    await startFarm(page);
    // No cancel verb is offered for a specialty contract.
    await expect(
      page.getByRole('button', { name: /cancel contract/i }),
    ).toHaveCount(0);
    test.fail(
      true,
      'gap: there is no cancel action and no penalty preview - the contract record has no end path in the dashboard',
    );
    await expect(
      page.getByRole('button', { name: /cancel contract/i }),
    ).toBeVisible();
  });

  test('Settlement results can be inspected from the contract screen.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The seed ticket is not the florist contract, and there is no delivery log.
    await expect(office.getByText(/delivery log/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: no contract screen exists for the florist programme, so no settlement can be inspected from it - the seed ticket filters it out',
    );
    await expect(office.getByText(/delivery log/i)).toBeVisible();
  });

  test('A refused delivery leaves cash and inventory unchanged.', async ({
    page,
  }) => {
    const request = page.request;
    const { sessionId } = await createSession(request);
    try {
      const before = await sessionDetail(request, sessionId);
      const cashBefore = before.context?.finance?.cashCents ?? 0;
      const result = await submitTurn(request, sessionId, [
        {
          name: 'settle_specialty_contract',
          args: { contract_id: 'ux-no-contract', lot_id: 'ux-no-lot' },
        },
      ]);
      expect(result.ok, 'the delivery is refused').toBe(false);
      const after = await sessionDetail(request, sessionId);
      expect(
        after.context?.finance?.cashCents ?? 0,
        'a refused delivery leaves cash unchanged',
      ).toBe(cashBefore);
      expect(
        after.context?.records?.length,
        'a refused delivery leaves inventory unchanged',
      ).toBe(before.context?.records?.length);
    } finally {
      await stopSession(request, sessionId);
    }
  });

  test('No raw tool name, JSON or contract id appears on the offer or delivery screens; the offer is named by florist and terms.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Crops');
    test.fail(
      true,
      'gap: the seed ticket leads with the raw contractId in mono and the delivery form asks for contract_id and lot_id as free text - no offer is named by florist and terms',
    );
    await noEngineIds(page);
  });

  test('Every field is bounded and defaulted: the start day is a picker of open days, quantity is capped by the reserved lot, and premium and shortfall are unit-labelled currency figures.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'settle-specialty');
    // Contract and lot are raw text; no day picker and no unit-bearing terms.
    await expect(action.getByLabel('Contract')).toBeEditable();
    await expect(action.getByLabel('Lot')).toBeEditable();
    test.fail(
      true,
      'gap: contract_id and lot_id are free text with no option list, no day picker, no lot-capped quantity and no unit-labelled premium or shortfall figures',
    );
    await expect(action.getByRole('combobox', { name: /contract/i })).toBeVisible();
  });

  test('Current state sits beside each choice: spot price next to the contract price, documents filed or missing, and the next due slot.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'settle-specialty');
    // The form shows neither the spot price nor the contract price.
    await expect(action.getByText(/spot/i)).toHaveCount(0);
    test.fail(
      true,
      'gap: spot and contract price are never joined, documents have no filed/missing checklist and no next due slot is shown',
    );
    await expect(action.getByText(/spot/i).first()).toBeVisible();
  });

  test('Signing and delivering end in an in-dialog receipt showing the premium or shortfall and the next obligation.', async ({
    page,
  }) => {
    await startFarm(page);
    const action = await openAction(page, 'settle-specialty');
    await action.getByRole('button', { name: 'Review' }).click();
    await action.getByRole('button', { name: /^(Do it|Run check)$/ }).click();
    await expect(action.getByText(/Receipt|That is done|That did not go through/)).toBeVisible();
    test.fail(
      true,
      'gap: the receipt keeps four cents lines and names no next obligation - the premium or shortfall is not shown as a settled line',
    );
    await expect(action.getByText(/next (due )?slot|next obligation/i)).toBeVisible();
  });

  test('A 360 px render of the contract detail and dialogs has no horizontal overflow and passes axe with no serious/critical findings.', async ({
    page,
  }) => {
    await startFarm(page);
    await openAction(page, 'settle-specialty');
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
  });
});
