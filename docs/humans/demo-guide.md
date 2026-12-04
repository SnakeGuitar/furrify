# Present the prototype

English · [Español](demo-guide.es.md)

With Node.js 22.18 or later, run `npm ci` the first time and then `npm run dev`. Open the local Vite address and use fictional information only. The interface is in Spanish and needs no backend connection.

## Two-minute walkthrough

1. **Explore.** The directory lists ten fictional creators across fursuits and accessories, cosplay and costume, and illustration and digital art. Try search, category, approximate budget and **Solo con cupo**. The heart saves profiles for comparison under **Mis encargos**.
2. **Profile.** Open **Taller Bruma**. Review portfolio, description, services, openings, lead time, conditions, revisions and indicative price. Every amount is an example, not a real workshop rate.
3. **New request.** Select **Solicitar cotización**. Complete category, product, name, description, at least one local visual reference, budget, currency, date, country, language and the adult declaration. Submit without the declaration to see validation. Submitting creates a persistent folio.
4. **Creator panel.** Use the **Modo demo** selector to switch to **Creador**. The prototype represents the creator of the most recent request; you can change the represented profile in **Mi estudio**. Open the request and select **Preparar cotización**. Set scope, price, currency, lead time, conditions, revisions and validity.
5. **Acceptance.** Switch back to **Comprador**. Open the commission under **Mis encargos**, review the quote and select **Aceptar cotización**. Acceptance creates a single order with frozen terms.
6. **Simulated payment.** In the commission record select **Simular pago**, confirm the simulation and watch the state move to **En proceso**. No card is requested and no money moves.
7. **Commission record.** The central screen brings together folio, fictional buyer and creator, references, original request, accepted quote, total, contracting state, payment state, history and illustrative progress. The commission card shows the proposed 5% model: 10,000 MXN → 500 MXN fee → 9,500 MXN to the creator before other charges and taxes.
8. **Completion.** As the creator, mark the commission complete from **Mi estudio → Encargos** or the record. As the buyer, confirm the state and history survive a reload.
9. **Administration.** Switch to **Administrador**. Review metrics calculated only from fictional records, requests, creators and orders. Under **Solicitudes → Recomendar**, select up to three creators with a required reason. Under **Creadores**, approve profiles or send them back for review.
10. **Code lookup.** Under **Consulta**, try **FUR-101** (selection), **FUR-000** (empty), **FUR-503** (recoverable adapter error) and **hola** (invalid format).

The **Restablecer demo** button in the footer or role selector restores the initial data. Changes persist in `localStorage` under `furrify.demo.v2` across reloads, but not after clearing browser storage.

## What is functional, simulated or still pending

| Area | In this prototype | Explicit boundary |
|---|---|---|
| Discovery and filters | Client-side functionality: search, category, approximate budget, availability, saved profiles and profiles. | Local fictional data; no real catalogue or publication permissions. |
| Request | Functional: validation, local references, age declaration, folio and persistence. | The declaration is not age verification. Nothing is sent to a real creator. |
| Quote and acceptance | Functional within the simulation: revision, expiry, rejection, acceptance, expired-quote blocking and duplicate-order prevention. | Access, creator identity and final commercial policy remain pending (D-01, D-02, D-11, D-12). |
| Payment and commission | Explicit simulation: fictional payment, local receipt and 5% breakdown. | No PayPal, Stripe, cards, credentials or real money. The fee is not approved (D-08). |
| Commission record and history | Client-side functionality with a demonstration state machine. | It does not replace final policy on states, cancellation, refunds or incidents (D-05, D-09, D-10). |
| Roles | Role selector for buyer, creator and administrator walkthroughs. | Not authentication or authorization. Anyone with the browser can switch roles. |
| Administration | Manual shortlist of up to three creators with reasons, profile review and metrics from fictional records. | No staff identities, real audit trail or real commercial figures. |
| Backend | Local adapter independent of React and TypeScript domain models. | ASP.NET Core, PostgreSQL, Docker and multi-user persistence remain unimplemented. |

The [specification](../product/requirements.md) keeps its production statuses. This extension demonstrates new categories and a transactional journey, but does not mark RF-014–RF-023 or production nonfunctional requirements as implemented or approved. Manufacturing, logistics, chat and delivery guarantees remain out of scope.
