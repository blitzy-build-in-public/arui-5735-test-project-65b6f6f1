# 1. Status

The project now ships two things side by side at the repository root: a React application that lists items and creates, edits and deletes them, and the original Python script that prints `Welcome to Blitzy`. All four items of the error-handling request are delivered (4 of 4) — a global error boundary with a fallback and a `Retry` button, retry with exponential backoff on every API call through one Axios interceptor, inline form validation messages drawn from the contract's single schema, and success and error toasts on every create, update and delete — and the greeting script is unchanged. The work stands at 74.3% complete in engineering hours. Before it runs in production a person has to review and merge the branch, an items API implementing the contract has to replace the local mock API the repository ships with, and the built bundle has to be deployed.

```mermaid
%%{init: {'theme': 'base', 'themeVariables': {'pie1': '#5B39F3', 'pie2': '#FFFFFF', 'pieStrokeColor': '#B23AF2', 'pieOuterStrokeColor': '#B23AF2'}}}%%
pie title Project Completion: 74.3%
    "Completed Work (75h)" : 75
    "Remaining Work (26h)" : 26
```

| Complete | Remaining | Tests passing | Blocking |
|---|---|---|---|
| 74.3% (75 h) | 26 h | 159 of 159 | 3 |

The hours are what an engineer working with an AI coding assistant would need, with testing, review and corrections included. The test count is the Vitest suite as it ran for this guide: 9 files, 159 tests passed. The greeting script has no test suite; its gate is the run command itself, which also passed in this checkout — exit 0, 18 bytes on standard output, nothing on standard error, output byte-identical to `Welcome to Blitzy` followed by a line feed.

# 2. Work Completed

The rows run from the original deliverable through the foundations of the application to the four error-handling layers and the screen that composes them. Hours are the completed hours of each capability and come to the 75 h in '1. Status'; testing, review and corrections are included in each figure.

| Capability | Status | Hours | Proven by | Not covered |
|---|---|---|---|---|
| The greeting script at the repository root (`Welocme.js`): one Python statement that writes `Welcome to Blitzy` to standard output | Complete | 3 | Running its gate from the repository root: `python3 Welocme.js` printed `Welcome to Blitzy`, exited 0, wrote 18 bytes to standard output and 0 to standard error; `cmp` against `Welcome to Blitzy` plus a line feed printed `identical`; the syntax check printed `COMPILE_OK`; the file is 27 bytes and md5 `3152756d4adbdaee730153f8c9e7ab18` (`Welocme.js`). The script has no test suite; its gate is the run command | Any operating system other than Linux and any Python version other than the two it ran on, and importing it as a module. On Windows the interpreter would end the line with a carriage return and a line feed, making the output 20 bytes |
| The item API contract and the single validation schema (`src/api/contract.js`): four endpoints and their methods, the item fields, seven validation rules with their messages, field-error normalisation, and a user-facing message for every failure shape | Complete | 11 | 80 tests pass — 70 in `src/api/contract.test.js` and 10 in `src/api/items.test.js` (`npx vitest run`) — pinning every rule message, the percent-encoded id in the update and delete paths, the `/api` base and its `VITE_API_BASE_URL` override, the field-error normaliser and the five error-message branches. In the running application an empty submit printed the three required messages | The cancelled-request message and the 200-character cut applied to server text are reached by unit tests only; no run of the application produces either |
| The application host, the build and test toolchain and the local mock API (`package.json`, `package-lock.json`, `vite.config.js`, `index.html`, `.gitignore`, `mock-api/server.mjs`, `src/test/setup.js`) | Complete | 9 | `npm install` resolved 121 packages from the lock file; `npm run build` bundled 90 modules with Vite 8.4.6 (exit 0, no warnings); `npx vitest run` ran 9 files and 159 tests (exit 0); the dev server proxied `GET /api/items` to the mock API and served the application | The `preview` script has not been run. The mock API's 1 MiB body cap and its refusal of a non-localhost origin were exercised with `curl`, not by a committed test |
| The global error boundary with its fallback and `Retry` button (`src/components/ErrorBoundary.jsx`, `ErrorBoundary.css`) | Complete | 6 | 8 tests pass in `src/components/ErrorBoundary.test.jsx`: the fallback appears when a child throws render, its only button reads exactly `Retry`, no error message or stack is rendered, `Retry` remounts the subtree and the fallback returns if the error recurs, focus lands on `Retry` and stays there across a failed retry, and the caught error reaches `console.error`. The running application showed the same fallback when the API returned a malformed item | Nothing: every branch of the component is exercised by those tests, and the malformed-payload path through the whole application was exercised against the mock API |
| Retry with exponential backoff on every API call (`src/api/retryInterceptor.js`, `src/api/client.js`, `src/api/items.js`) | Complete | 11 | 25 tests pass in `src/api/retryInterceptor.test.js`, plus 2 base-path tests in `src/api/items.test.js`: three retries after the initial attempt with 1000, 2000 and 4000 ms waits, four requests on exhaustion, rejection with the original error, no retry for a 400, 422 or cancelled request, idempotent registration, and exactly one response interceptor on the shared instance. Runs against the mock API made 503, 503, 201 at about 1004 and 2004 ms, and four 503 attempts spanning about 7 s | No request has been made against a real backend; the interceptor has only met the bundled mock API and the scripted adapters the tests supply |
| Inline form validation messages from the contract schema (`src/components/ItemForm.jsx`, `ItemForm.css`) | Complete | 11 | 16 tests pass in `src/components/ItemForm.test.jsx`: one message per offending field as the input's immediate next sibling, `aria-invalid` and `aria-describedby` on the input, `role="alert"` on the message, validation on submit and re-validation on change or blur afterwards, no submit while invalid, API field errors reusing the slots, and focus kept on the pending submit button. A browser run on this checkout rendered `Name is required.`, `SKU is required.` and `Quantity is required.` under their fields with no request sent | A server field-level error rendered inline is covered by unit tests only: the mock API returns field errors only for a payload the form itself would have blocked |
| Toast notifications for every mutation (`src/mutations/useItemMutations.js`, `src/toast/ToastProvider.jsx`, `src/toast/toastContext.js`, `src/toast/useToast.js`, `src/toast/toast.css`, `src/api/items.js`) | Complete | 12 | 28 tests pass — `src/mutations/useItemMutations.test.jsx` 8, `src/toast/ToastProvider.test.jsx` 10, `src/api/items.test.js` 10 — covering `Item created.` / `Item updated.` / `Item deleted.` as `role="status"` toasts, one `role="alert"` toast per rejected mutation, the polite live region, the 5000 ms auto-dismiss pinned to its literal, manual dismissal and timer cleanup. A browser run on this checkout showed one `POST` 201 followed by one `Item created.` toast and a `DELETE` 204 followed by `Item deleted.` | Nothing: the success and error paths are exercised by tests and by runs of the application |
| The item screen and the composition of the four layers (`src/components/ItemManager.jsx`, `ItemManager.css`, `src/App.jsx`, `src/main.jsx`, `src/styles.css`) | Complete | 12 | 12 tests pass — `src/components/ItemManager.test.jsx` 11 and `src/App.smoke.test.jsx` 1 — covering the list load and its failure state, create, update and delete with their toasts, a failed load with no toast, an empty collection and the boundary catching a malformed payload. A browser run on this checkout rendered the two seeded rows with labelled values (`Name Widget SKU WID-001 Quantity 4`) and buttons named `Edit Widget`, `Delete Widget`, `Edit Gadget`, `Delete Gadget`, with no console errors and all six API calls answered 2xx | The stale-response guard in the list loader (`src/components/ItemManager.jsx:34-50`) is not exercised: no test drives two overlapping loads |

# 3. Work Remaining

Most urgent first. The first three tasks stand between this delivery and production; the rest improve or confirm what is already there. The hours are what an engineer working with an AI coding assistant would need, and they come to the 26 h in '1. Status'.

| Task | Why it matters | Priority | Hours | Blocks release |
|---|---|---|---|---|
| Read the delivered work and merge the branch — 11 commits from `2fc30c2` to `371148b`, 38 tracked files, 159 tests — and settle the decisions '4. Divergences' leaves to you: the contract the delivery had to author, the retry arithmetic, the toast scope and the greeting's name | Nothing runs in production until a person has accepted the change and answered the questions the work could not answer for you; until then it sits unmerged on the delivery branch | Medium | 4 | Yes |
| Give the application an items API and point it there: implement `GET/POST/PUT/DELETE /api/items` with the envelopes and field rules stated in `src/api/contract.js` (`:15-27` and `:86-128`), set `VITE_API_BASE_URL` to that service's base path including `/api` at build time (`src/api/client.js:16`), and test the application against the real service | As delivered the application can only talk to the bundled mock API (`mock-api/server.mjs`), which holds items in memory, answers on localhost and is never imported by the application; until a real service answers the contract nothing persists and nothing works beyond one machine | Medium | 8 | Yes |
| Deploy the built application: run `npm run build` and serve `dist/` over HTTPS from your static host or web server, with the caching and content-security headers you use for other static sites | The repository carries no deployment configuration and none was added; without this the application has no address in production | Medium | 8 | Yes |
| Take the keyboard focus and the scroll position out of the list reload's hands: restore focus to a stable control after a row is deleted, and keep the page where it was across the reload that follows a create or delete (`src/components/ItemManager.jsx:79-88`) | After a delete a keyboard user is returned to the top of the page, so the next Tab starts at the header; and every create or delete scrolls the page back to the top | Low | 2 | No |
| Add a test that drives two overlapping list loads so the stale-response guard in the loader (`src/components/ItemManager.jsx:34-50`) is exercised | The guard is delivered code that no test covers; a change that broke it would fail nothing | Low | 1 | No |
| Add the project's two-part gate to your pipeline: `npm ci`, `npm run build`, `npx vitest run` and the two Python gate commands in '5. Run It' | No CI configuration exists and none was added, so nothing runs the 159 tests or the greeting's gate on a change unless your pipeline does | Low | 2 | No |
| Confirm the greeting on the systems you will run it on, with the commands in '5. Run It' | `Welocme.js` has run only on Linux under CPython 3.13.18 and 3.14.4, and the 18 bytes assume the interpreter's default line ending and UTF-8 standard output | Low | 1 | No |
| Decide what authentication the production API needs before it is exposed beyond your network | Anyone who can reach `/api/items` can create, change and delete every item; the work added no authentication or authorization because the request asked for none | Medium | — | No |

A dash marks work outside the plan, which does not count toward completion.

# 4. Divergences

Each row is a place where the delivery departs from what was planned or ruled, or a decision it accepts rather than makes. Where the error-handling request required the departure, the reason is that request and no action follows; the rows that leave you a decision say so.

| Plan or rule said | Delivered | Why | Action |
|---|---|---|---|
| The project is a single terminal-only Python file, with no interface, no manifest, no dependency, no API, no test suite and no build step (AAP 0.1.3, 0.4, 0.5.3–0.5.5, 0.6.1, 0.7.2, 0.11.2) | A React 19 + Vite 8 application at the repository root — `package.json`, `package-lock.json`, `vite.config.js`, `index.html`, `.gitignore`, `src/**`, `mock-api/server.mjs` and nine test files — beside the untouched `Welocme.js` (`package.json`, `src/App.jsx`) | The error-handling request named React errors, an Axios interceptor, a form over an API contract and mutation toasts, none of which a one-line script can carry | None needed — the request required the application. The decisions it leaves have their own rows below |
| Item 3 of the request: validate "using the validation schema already defined in the API contract" (no contract or schema existed in the repository) | `src/api/contract.js` is that contract and holds the single schema: items have `name` (required, 3–50 characters after trimming), `sku` (required, matching `^[A-Z0-9-]{3,12}$`) and `quantity` (required, a whole number of at least 1); items are served at `GET/POST /api/items` and `PUT/DELETE /api/items/:id` with `{ items }`, `{ item }`, 204 and `{ message, errors? }` envelopes (`src/api/contract.js:10-37`, `:86-128`) | The repository held one 27-byte script and nothing else, and all four requested items presuppose a contract and a schema | Decide that these fields, rules, paths and envelopes are what your backend will implement. If they differ, `src/api/contract.js` is the only file that states them, and the change is a change to that file |
| Item 2 of the request: "3 attempts, 1s/2s/4s delays" | Three retries after the initial attempt — four requests in total — waiting 1000, 2000 and 4000 ms (`src/api/retryInterceptor.js:23`) | Three delays are stated, but three attempts would need only two, so the reading that uses every stated number was taken | Confirm the reading. If three requests in total was meant, set `RETRY_CONFIG.retries` to 2 at `src/api/retryInterceptor.js:23`; nothing else refers to the count |
| Item 2 of the request: retry "to all API calls" | Every call goes through the one shared instance, but only a network failure, a timeout or HTTP 408, 429, 500, 502, 503, 504 is retried; 400, 401, 403, 404, 409 and 422 fail at once, and after the last attempt one error surfaces, about 7 seconds after the action (`src/api/retryInterceptor.js:31`, `:45-51`, `:93-103`) | Resending a request the server rejected as malformed or missing changes nothing, and surfacing once avoids one toast per attempt | Confirm that a client-error response should not be retried and that an error appearing after the waits is acceptable |
| Item 4 of the request: toasts "on all mutation operations (create, update, delete)" | Create, update and delete each raise one success toast on resolution and one error toast on rejection; `GET /api/items` raises none, and a failed load shows an inline `Couldn't load items.` with a `Try again` control (`src/components/ItemManager.jsx:129-138`) | A read is not a mutation, and a toast for a failed load would report the same failure in two places | Confirm that a failed load should carry no toast |
| No input and no attack surface, so no control (AAP 0.1.1 NFR-5, 0.2.1, 0.11.2) | Input is validated against the contract before any request, values render as React text, the fallback and toasts show no stack trace, raw error or credential, and the application sends no credential; there is no authentication or authorization anywhere (`src/components/ItemForm.jsx:102-107`, `src/api/contract.js:163-214`) | The request asked for input handling, API calls and error surfaces, and asked for no authentication | Decide what authentication the production API needs before it is exposed beyond your network — the task in '3. Work Remaining' |
| No external service and no API contract (AAP 0.3.3) | The only implementation of the contract is `mock-api/server.mjs`, an in-memory stand-in seeded with two items, reachable through the dev proxy and never imported by the application | No backend exists in the repository, and the application needed something to call for development and verification | Supply a real items API before production — the task in '3. Work Remaining' |
| Per-clone partitioning: the project binds no port, opens no socket and writes no build output | The mock API binds a localhost port (`PORT`, default 4010) and the dev server binds a port chosen at run time, while `npm run build` writes `dist/`; `node_modules/` and `dist/` are git-ignored and uncommitted, and no `.env`, README, container, CI or lint configuration was created (`.gitignore`, `vite.config.js`, `mock-api/server.mjs:10`) | The application needs a server and a build, and the request's validation needs both | None needed |
| The request's literals: Python source in a file named `Welocme.js` (AAP 0.1.2, 0.5.1) | Unchanged: `Welocme.js` at the repository root, 27 bytes, one line `print("Welcome to Blitzy")`, run as `python3 Welocme.js`; `node Welocme.js` still fails with `ReferenceError: print is not defined` (`Welocme.js:1`) | The name and the language were kept byte for byte as the request wrote them, and the error-handling work did not touch the file | Decide whether the name should be `Welcome.js` and whether Python in a `.js` file is what you intended; a rename touches this one file and nothing else refers to it |
| Known behaviour accepted rather than fixed: creating or deleting an item returns the page to the top, and deleting a row leaves keyboard focus on the page body (`src/components/ItemManager.jsx:79-88`) | Not changed — the list reloads after every successful mutation, and the button that held focus unmounts | The reload is how the list reflects a mutation, and this behaviour was outside the four requested items | The review decides whether to fix it — the task in '3. Work Remaining' |

# 5. Run It

**What has to be installed first.** Node.js 22 and npm 11 for the application — verified on Node v22.24.0 and npm 11.21.3, and `npm install` takes everything else from `package-lock.json`. Python 3 for the greeting script — verified on CPython 3.13.18 as `python3`. Nothing else: no database, container or global package. The repository pins no Node version floor; the figures below come from the versions named.

**What a person has to set.**

- `VITE_API_BASE_URL` — the base path the browser calls, replacing `/api` entirely, so it must include `/api` — for example `https://api.example.com/api` (`src/api/client.js:16`). Set it when building or starting the dev server.
- `VITE_API_PROXY_TARGET` — where the dev server forwards `/api` requests; it defaults to `http://127.0.0.1:4010` (`vite.config.js:12`).
- `PORT` — the port the mock API listens on at `127.0.0.1`; it defaults to 4010 (`mock-api/server.mjs:26`).
- `MOCK_FAIL_FIRST_N` and `MOCK_FAIL_STATUS` (default 503) — make the mock API answer the first N requests of each method and path with that status, so the retry and its waits can be watched.
- `MOCK_MALFORMED_FIRST_N` — make the first N list requests return an item whose `name` is an object, so the error boundary shows its fallback.
- `PYTHONIOENCODING` — leave it unset when measuring the greeting; it overrides the interpreter's standard-output encoding and changes the byte count.

**Commands, in the order they were run.** Every command below was run from the repository root of this checkout, and the output shown is what it printed.

```
$ python3 --version
Python 3.13.18
$ node --version
v22.24.0
$ npm --version
11.21.3

$ npm install --no-fund --no-audit --prefer-offline
up to date in 437ms

$ npm run build
vite v8.4.6 building client environment for production...
✓ 90 modules transformed.
dist/index.html                   0.58 kB │ gzip:  0.38 kB
dist/assets/index-xN7dRNDR.css    6.60 kB │ gzip:  1.49 kB
dist/assets/index-CW2zQhAg.js   291.25 kB │ gzip: 94.12 kB
✓ built in 100ms

$ npx vitest run
 Test Files  9 passed (9)
      Tests  159 passed (159)
```

Then bring the application up against the bundled mock API. Choose ports that are free on your machine; start each in its own terminal, or background it, because both keep running:

```
$ PORT=43011 node mock-api/server.mjs
Mock API listening on http://127.0.0.1:43011/api/items

$ VITE_API_PROXY_TARGET=http://127.0.0.1:43011 npx vite --host 127.0.0.1 --port 43012 --strictPort
VITE v8.4.6  ready in 158 ms
➜  Local:   http://127.0.0.1:43012/

$ curl -fsS http://127.0.0.1:43012/api/items
{"items":[{"id":"1","name":"Widget","sku":"WID-001","quantity":4},{"id":"2","name":"Gadget","sku":"GAD-002","quantity":1}]}

$ curl -fsS -o /dev/null -w '%{http_code}\n' http://127.0.0.1:43012/
200
```

Open `http://127.0.0.1:43012/` in a browser: the two items are listed under the `Items` heading with the create form above them. `--host 127.0.0.1` is in the dev-server command because on the machine used for this guide `localhost` resolved to the IPv6 loopback and the port check failed until the host was pinned; on yours `npx vite --port 43012` may be enough. To watch the error handling, start the mock API with a knob, for example `MOCK_FAIL_FIRST_N=2 PORT=43011 node mock-api/server.mjs` (the first two requests answer 503, so a create takes about three seconds and then succeeds) or `MOCK_MALFORMED_FIRST_N=2 PORT=43011 node mock-api/server.mjs` (the list arrives malformed and the fallback with its `Retry` button appears). The mock API keeps its items in memory, so a restart returns it to the two seeded items.

Then the greeting's gate:

```
$ env -u PYTHONIOENCODING python3 Welocme.js; echo "exit=$?"
Welcome to Blitzy
exit=0

$ env -u PYTHONIOENCODING python3 Welocme.js | wc -c
18

$ env -u PYTHONIOENCODING python3 Welocme.js 2>&1 1>/dev/null | wc -c
0

$ env -u PYTHONIOENCODING python3 Welocme.js | cmp - <(printf 'Welcome to Blitzy\n') && echo identical
identical

$ python3 -B -c "import ast; src=open('Welocme.js','rb').read(); compile(src,'Welocme.js','exec'); ast.parse(src, feature_version=(3,4)); print('COMPILE_OK')"
COMPILE_OK
```

Two cautions. Do not run `python3 -m py_compile Welocme.js` to check the script: it writes a `__pycache__` directory into the repository, and the `ast.parse` command above writes nothing. And use `python3`, not `/usr/bin/python3`, which on the machine used for this guide is Python 3.14 and prints a stale traceback to standard error on every run. `node Welocme.js` fails with `ReferenceError: print is not defined` — that is expected, because the file is Python despite its extension.
