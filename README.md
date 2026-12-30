# Swafinix · Voice property search

Describe a home in everyday language, review the filters and compare advertised prices. This React and TypeScript frontend also provides an editable, account-free sample on the home page. [Open the Express backend](https://github.com/dyadav27/Swafinix-AI-Backend).

## [Open the free demo](https://swafinix-homes.onrender.com/)

Try an editable property request, browser dictation where available and outgoing Google search links. Signed-in chat searches four property sites through the backend using Tavily credits. It retries once for sparse results and caches searches for ten minutes. Ranking counts supported preferences equally, then prefers fewer conflicts and lower price. Availability is unverified. Text prompts use rules by default. For a provider-connected production build, configure the corresponding backend credentials and enable VITE_TEXT_CHAT=true and VITE_LISTING_SEARCH=true independently. Vapi calls require separate voice settings.

## Try it

1. Open the sample search and enter “Buy a 1 to 2 BHK in Ghatkopar under 3 crore”.
2. Switch to the Powai example to see how the parser handles rent and spoken budgets.
3. With the API configured, sign up, choose **Find homes**, and select amenities. Compare two results or save one to your shortlist.
4. With Vapi configured, try “Compare the first two” or “Save the second property”. Review a draft after the call and decide whether to share it.

~~~mermaid
flowchart LR
  Voice[Vapi voice events] --> Filters
  Text[Manual criteria] --> Filters
  Filters --> API[Swafinix API]
  API --> Cards[Ranked listings]
  Cards --> Compare
  Cards --> Shortlist
~~~

## Local development

Use Node.js 24 and npm. Start the backend on port 8000 for authenticated features.

~~~powershell
npm ci
Copy-Item .env.example .env.local
npm run dev
~~~

Open http://localhost:8080. Use npm test to run parser, matching and simulated voice tests. Use npm run build to create dist, including direct entry points for login, signup, chatpage and dashboard.

VITE_API_BASE_URL overrides the backend origin. Voice requires a Vapi public key and assistant ID. Google sign-in requires the Firebase web configuration and corresponding backend credentials. Every VITE_ value is visible in the browser. Keep private API keys and database credentials on the backend.

## How recommendations work

Each stated preference receives equal weight. Unknown details earn no points and appear separately in the breakdown. The score describes evidence in a listing excerpt. Confirm price and availability on the linked portal. Map links show the locality only. The transcript parser covers selected English phrasing and Indian localities, so all filters remain editable.

## Credits

Swafinix began as a collaborative real estate AI hackathon project. Contributors across the original repositories include [sarangpatil2905](https://github.com/sarangpatil2905), [PrathamShid07](https://github.com/PrathamShid07), [dyadav27](https://github.com/dyadav27) and NightSlayer7852. This public edition starts with a fresh history and retains the team's attribution. It contains no production data or deployment credentials.
