# Architecture and boundaries

```mermaid
flowchart LR
    U[Angular signals / xterm input] --> P[Allowlist parser]
    P --> E[Engine]
    E --> V[Work tree and index maps]
    E --> G[isomorphic-git object store]
    G --> F[LightningFS on IndexedDB]
    E --> R[Simulated origin and peer]
    E --> D[D3 ancestry view]
    E --> T[Task state predicates]
    T --> X[XP in localStorage]
    E --> L[Local mentor]
    L -. optional enums .-> B[Backend proxy]
    B -. JSON .-> M[LLM]
```

The Angular app uses standalone components and runtime template compilation with Vite. View events call a single interpreter. An engine instance owns one workspace, separate from a task fixture. The injected object store is shared. The workbench snapshot is persisted via idb-keyval. Task sessions reset when left, completed IDs persist. Use one tab at a time.

```mermaid
sequenceDiagram
    participant User
    participant Engine
    participant Store
    participant UI
    User->>Engine: git commit -m Start
    Engine->>Engine: validate arguments and staging area
    Engine->>Store: writeBlob, writeTree, writeCommit, writeRef
    Store-->>Engine: Git object IDs
    Engine->>Engine: advance teaching ref, update reflog
    Engine-->>UI: state, output, lesson check
```

## Semantics
The engine creates actual content-addressed objects with isomorphic-git. The educational branch, index, stash, reflog and remote models are maps. The store's sandbox ref anchors the latest write. Snapshot rollback protects the visible workspace on exceptions. Orphan objects can remain on disk. A conflicting merge intentionally leaves editable state. Graph nodes include simulated peer commits for teaching. Tracking refs change on fetch, pull or push. The course uses file-level three-way comparisons. Rebase replays a linear sequence. Unsupported overlaps abort the replay. The command explorer documents representative forms, not an exhaustive CLI grammar.

## Optional LLM adapter
Default GitHub Pages builds run the local rules without a network call. To opt in on a separate deployment, configure server-only environment variables ALLOWED_ORIGIN (exact web origin), LLM_URL (HTTPS chat completions endpoint), LLM_MODEL, LLM_API_KEY and optionally PORT. Run node mentor/proxy.mjs behind an authenticated HTTPS reverse proxy with per-user rate limits, request timeouts and a spending cap. It binds to loopback. CORS and the sample process-wide rate limit do not authenticate clients. Build the frontend with VITE_MENTOR_URL set only to the public HTTPS proxy URL. Never supply secrets to Vite.

Click LLM to ask for a choice between a rule-selected action and history review. Only language and a validated action ID cross the boundary. No repository content, terminal strings or free-form prompts enter the request. The browser validates a one-field response and renders a local suggestion. A separate user action is always required to run it. Provider failures keep local guidance. The optional provider is a narrow recommendation experiment. It does not generate code or arbitrary text.

## Evaluation examples
tests/extra.test.ts exercises a rejected push with preserved history, conflicts, an allowed response, unexpected keys, injected instructions and unauthorized actions. For a provider evaluation, compare recommended IDs with the state transitions in tests/course.test.ts and review rejected answers separately. No live-provider benchmark is claimed.
