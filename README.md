# GitMaster – Interactive Git Playground

[Launch the playground](https://navycoder70.github.io/git-master/) · [Türkçe](README.tr.md) · [Architecture](docs/architecture.md)

Type a Git command and see the files, staging area and branch history change. The guided tour lets you make a mistake on purpose. Ada pushes a commit before you do. Your push fails. Pull both histories together, inspect the two-parent commit and push again. No account or Git installation required.

![Running GitMaster playground](docs/desktop.png)

## Try it
- Run `git merge dev` in the sample. Select a graph node to inspect its parents, diff, tree and blobs.
- Choose **Guided tour** for the 13-step exercise. Starting a new tour replaces the free workspace.
- Work through 40 lessons across five levels and 12 company scenarios. The tasks inspect state or read results. Earn XP and export completed lesson IDs as JSON.
- Try **Scenarios → Color conflict**. Compare the base with both edits and stage a resolution.
- Press Ctrl K for the command library, Tab for suggestions and ↑ for history. Change language or theme in the header.

![Three-way resolution](docs/conflict.png)

[Mobile walkthrough screenshot](docs/mobile.png)

## Engineering
Angular standalone components and signals, strict TypeScript, Tailwind, xterm.js and D3. A typed command parser drives an isolated workspace. isomorphic-git writes objects through LightningFS. IndexedDB saves the sandbox and localStorage saves progress. See the [diagrams and optional mentor setup](docs/architecture.md).

## Develop
Use Node 22 and npm. Open the Vite URL with the /git-master/ path.
```sh
git clone https://github.com/navycoder70/git-master.git
cd git-master
npm ci
npm run dev
```
## Verify
```sh
npm run lint
npm test
npm run build
npm run e2e
```
Vitest measures src/core. The local release run measured 98.77% lines and 90.11% branches in 61 tests. Playwright targets installed Edge by default. Set BROWSER=chrome for installed Chrome. The browser suite serves dist automatically. Set SHOTS=1 to refresh screenshots.

## Release
In repository Settings → Pages choose GitHub Actions. Push to main. The workflow installs the lockfile, lints, tests, builds, runs Playwright, then deploys dist. The app uses one entry point without server-side routes. For a fork, adjust the Vite base, Playwright URLs and homepage links.

## Limits and next steps
This is a teaching subset of Git. Only the simulated demo remote is supported. File-level merge, linear rebase, stash, branch pointers, review and remote operations are simplified. Use small text files. No shell execution, network Git, binary workflows or real pull requests. Data is local to this browser. Exercises restart when left. The guided sequence follows the displayed commands. Default mentoring uses rules. The optional proxy selects bounded recommendations and has no bundled credentials.

Next steps include line-level merging, more CLI options and richer provider evaluation. See the [roadmap](docs/ROADMAP.md), [contribution guide](CONTRIBUTING.md), [security notes](SECURITY.md) and [MIT license](LICENSE).
