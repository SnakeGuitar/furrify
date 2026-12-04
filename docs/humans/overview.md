# What Furrify offers

English · [Español](overview.es.md)

Finding someone to bring a character to life means weighing style, budget, availability and trust. Furrify connects adult buyers with independent creators. It facilitates discovery and contracting; it does not manufacture the products. The local prototype now covers fursuits and accessories, cosplay and costume, and illustration and digital art.

The high-fidelity demo browses ten fictional creators with working search, category, approximate-budget and availability filters. Each profile shows a portfolio, services, indicative prices, openings, lead time, conditions and revisions. A buyer can save profiles and submit a brief with local visual references. A demonstration role selector then lets the same session act as the chosen creator to issue a quote, return as the buyer to accept it, and complete a simulated payment. The commission record keeps the folio, parties, references, accepted terms, payment state, history and illustrative progress in one place.

Everything persists in the browser through a local adapter. There is no authentication, backend, database, external service or real money. The admin panel calculates its metrics only from these fictional records and publishes up to three manually justified recommendations per request. FUR-101, FUR-000 and FUR-503 remain available under **Consulta** for the original lookup scenarios.

The buyer and creator remain the commercial counterparties. Manufacturing, delivery guarantees, advanced logistics, chat and real payment integration are outside the prototype. The team still needs to decide access and age policy, data sharing, creator identity, final commercial rules and state policies. [Try the demo](demo-guide.md).

The functional specification is in the [requirements](../product/requirements.md), [architecture](../architecture/overview.md) and [decision register](decisions.md). The demonstration extension does not change the approval or implementation status of production requirements.

## What the prototype demonstrates and what a pilot requires

| Stage | Demonstrable behavior | Requirement for real operation |
|---|---|---|
| Discovery | Compare fictional works, specialties, countries, price bands and availability; search and filter the directory. | Onboard real creators and record, maintain and revoke profile and work permissions. |
| Buyer decision | Save profiles and describe a project with category, product, budget, currency, deadline, references and adult declaration. | Resolve access, account or link recovery and an adult-participation policy (D-01/02). |
| Quote and acceptance | Creator studio issues a scoped, priced, expiring revision; buyer accepts or rejects it; expired quotes and duplicate orders are blocked. | Enforce creator identity and resource ownership, and approve final quote and access policy (D-11, D-12). |
| Contracting | Create one order from the accepted quote with frozen terms, status and history. | Persist in PostgreSQL with owner authorization, concurrency control and staff review where required. |
| Payment | Simulate payment and show the proposed 5% breakdown. | Approve recipient and fee policy, integrate a real provider and verify Sandbox evidence separately (D-08, D-09). |
| Administration | Curate up to three justified creators, review profiles and calculate metrics from fictional records. | Staff identity, authorization, audit and operating policy (D-02, D-03, D-05). |
| Introduction | The demo keeps buyer and creator identities fictional. | Approve recipient-specific consent and record introductions before sharing contact details (D-03/04). |

To evaluate the demo, ask a buyer to find a creator, submit a request, switch to the creator role to quote, then accept and simulate payment as the buyer. Ask them to explain the difference between a saved profile, a quote and a formed order. Browser tests exercise the same journey; comprehension and usefulness still require observing evaluators during the presentation.
