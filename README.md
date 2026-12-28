# MRI Dry Run

Practise the breath-hold before the scan. Breathe, and the picture smears. Hold, and it comes out sharp.

**Score: 9 of 17 proven.** Every row links to raw output. Anything not run says so.

[Watch the demo](https://mri-dry-run.netlify.app/#demo)

## Use of the technology

| ID | Claim | Target | Result | Status | Proof |
| --- | --- | --- | --- | --- | --- |
| T1 | Live breathing from SmartSpectra drives the picture | 25 or more samples a second for 60 s | not measured yet | NOT RUN | none |
| T2 | The camera can tell a hold from breathing | 2 of 3 holds score 0.80 or more, 3 of 3 breathing runs score under 0.55 | chest: 0 of 3 holds sharp, 3 of 3 breathing runs ruined | FAIL | [proof](evidence/T2/2026-12-27T19-59-12-936Z.txt) |
| T3 | The picture keeps up with the person | each rebuild under 16 ms | median 5.7 ms, slowest 12.5 ms of 200 (cloud machine, not Lino's laptop) | PASS | [proof](evidence/T3/2026-12-28T07-18-51-537Z.txt) |
| T4 | The scan maths is tested | all tests pass | passed | PASS | [proof](evidence/T4/2026-12-28T07-18-50-485Z.txt) |
| T5 | Delay from chest to screen | median under 1 s | not measured yet | NOT RUN | none |

## Usability

| ID | Claim | Target | Result | Status | Proof |
| --- | --- | --- | --- | --- | --- |
| U1 | A first-time user finishes alone | 3 of 3 people, under 4 minutes | not measured yet | NOT RUN | none |
| U2 | It says when it cannot read you | 5 of 5 blocked views end the try within 2 s | not measured yet | NOT RUN | none |
| U3 | It works from the keyboard | full run, no mouse | recorded session to compare screen with keys only | PASS | [proof](evidence/U3/2026-12-28T07-18-57-029Z.txt) |
| U4 | Text is readable | contrast 7:1 or better | lowest 7.5:1 across 14 text pairings, smallest text 16 px | PASS | [proof](evidence/U4/2026-12-28T07-18-53-417Z.txt) |

## Originality

| ID | Claim | Target | Result | Status | Proof |
| --- | --- | --- | --- | --- | --- |
| O1 | No other entry under the tag does this | titles and descriptions checked on the day | 2 other posts mention MRI, scan or breath-hold, of 427 checked | FAIL | [proof](evidence/O1/2026-12-27T21-49-51-940Z.txt) |
| O2 | Closest product compared | MyMRI listing checked and dated | not measured yet | NOT RUN | none |

## Consent and data

| ID | Claim | Target | Result | Status | Proof |
| --- | --- | --- | --- | --- | --- |
| P1 | The camera stays off until you agree | 0 camera requests before consent | 0 camera requests before consent, 1 after | PASS | [proof](evidence/P1/2026-12-28T07-20-13-256Z.txt) |
| P2 | SDK telemetry is off | flag set and asserted in a test | enableTelemetry is false in 2 of 2 SDK setups | PASS | [proof](evidence/P2/2026-12-28T07-18-53-613Z.txt) |
| P3 | No video is saved | 0 video files after a full run | 0 video files in the app folder after a full run (67 files checked) | PASS | [proof](evidence/P3/2026-12-28T07-20-24-463Z.txt) |
| P4 | Delete removes everything | 0 files left | 0 files left after Delete everything (2 before) | PASS | [proof](evidence/P4/2026-12-28T07-21-21-067Z.txt) |

## Contest rules

| ID | Claim | Target | Result | Status | Proof |
| --- | --- | --- | --- | --- | --- |
| R1 | Every entry requirement is met | all items on the checklist | not measured yet | NOT RUN | none |
| W1 | Plain writing | 0 banned words | passed | PASS | [proof](evidence/W1/2026-12-28T07-18-54-370Z.txt) |

## Notes on the rows

**T2.** What the tests showed. Every number here is in the T2 proof files. Breathing smeared the picture every time: 9 of 9 breathing runs with a signal scored under 0.55, over three gate runs of two recordings (recording 2 was scored from a compressed copy and from the full-quality file). Holds did not come out sharp: 1 of 8 scored holds in those gate runs reached 0.80, on the compressed copy. The full-quality file scored 0.65 on that same hold. All runs so far are phone videos played through SmartSpectra on a cloud machine, with talking detection off. No live webcam run yet. This row stays open for one, and a new run is added next to these, not over them.

## Run it

```bash
git clone https://github.com/linoxbt/mri-dry-run && cd mri-dry-run
npm install
cp .env.example .env   # add your Presage API key
npm run dev
```

No key? Choose "Play a recorded session" on the first screen. It is labelled as recorded the whole time. Full setup: [docs/SETUP.md](docs/SETUP.md).

## Not proven

- Whether practice here changes a real scan. Nobody has tested that.
- People lying down. You practise sitting up.
- Dark or striped clothing, which the SDK docs say to avoid.
- Anyone other than healthy adults.

How it works: [docs/SPEC.pdf](docs/SPEC.pdf). Raw proof: [evidence](evidence/README.md).
