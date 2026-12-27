# MRI Dry Run: rules for the coding agent

Read docs/SPEC.pdf in full before your first edit. If it disagrees with this file, stop and ask Lino.

## The product in one line
Practise the breath-hold before the scan. Breathe, and the picture smears. Hold, and it comes out sharp.

## Order of work
Follow gates G0 to G6 in spec section 9. Never start a gate before the last one passes.
Copy the code in Appendix A exactly. It is tested. Change it only when a test or a real recording proves it wrong.

## Stop and ask Lino when
- Gate G1 fails.
- The SDK does something spec section 6 does not describe.
- You want a new dependency, server, account or paid service.
- A task needs his body, his key, his voice, another person, or a post in public.

## Never
- Invent a number, quote, user, test result, screenshot or recording.
- Show made-up breathing in live mode. If there is no signal, say so on screen.
- Edit README.md or anything inside evidence/ by hand.
- Delete, hide or overwrite a failed run. Fix the code and run it again.
- Put the API key in code, logs, commits, screenshots or a VITE_ variable.
- Use a real medical scan.
- Say or imply that the app diagnoses, treats, or changes the result of a real scan.
- Add anything from the "Do not build" list.
- Publish, post, push a release or message anyone. Lino does that.

## Every change
1. Read the file first. Make the smallest change that works.
2. Run: npm run check
3. Commit in plain words: what changed and why. One change per commit.
4. If a claim on the scorecard is affected, run its evidence again, then: npm run scorecard

## Evidence
- Proof comes from: npm run evidence -- <ID> "<command>". It saves raw output and a hash.
- A script that measures something prints one line starting with "RESULT: ".
- Exit code 0 means the target was met. Anything else is a fail, and it stays in the folder.
- Notes about people (U1) and live checks (U2) are written by Lino. You never fill them in.
- Label made-up data as made-up in the file name and in the output.

## README
- README.md is a scorecard, always. It is generated from scorecard.json and evidence/manifest.json.
- Rows read: claim, target, result, status, proof. Results are numbers or counts.
- FAIL and NOT RUN stay visible.
- No feature lists, architecture, tech stack, roadmap or badges. That belongs in docs/.

## Writing
- Everything a person reads must pass: npm run words
- Short sentences. Everyday words. Say what happens, not how good it is.
- No em dashes, exclamation marks, emoji, or "it's not X, it's Y" lines.
- No list of three adjectives. No opening question. No closing summary.
- Comments explain why. They never repeat the code.

## SDK
- Use the smartspectra MCP server or its skill for any API detail. Do not guess.
- Renderer code imports from @smartspectra/node-sdk/renderer and /messages only.
- enableTelemetry is always false.
- start() resolving does not mean it works. Wait for status 3.

## Done means
npm run check exits 0, every scorecard row has been run, and Lino has watched one full live session.
