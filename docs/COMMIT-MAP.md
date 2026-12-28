# Commit IDs before and after the history rewrite

On 28 December 2026 the commit history was rewritten so that every commit shows Lino as its
author. Only names and message trailers changed: every file in every commit is the same, and
each pair below has the same file tree.

Each proof file in `evidence/` records the commit it ran on, under its old ID. Proof files are
never edited, so use this table to find the commit an old ID now has.

| Old ID | New ID | Commit |
| --- | --- | --- |
| `bcc9285` | `bcc9285` | Update README.md |
| `49b93d6` | `8c778a2` | Add the build spec and the rules for the coding agent |
| `30755f5` | `7b9d0e1` | Copy the tested code from Appendix A |
| `7080620` | `5a3e2df` | Add package-lock.json from npm install |
| `12349d4` | `a353182` | Generate the README scorecard |
| `0c4fb16` | `7153b33` | Save G1 sessions from the main process |
| `3408778` | `d786231` | Replace the G0 test page with the G1 recorder |
| `f21fb52` | `48c7507` | Record G1 from a phone video when there is no webcam |
| `f85ecc1` | `01e66e3` | Keep video files out of the repo |
| `613d990` | `c4a0666` | Make the video route work on a real phone recording |
| `5ea3bb4` | `93927c6` | Record the first G1 attempt: FAIL |
| `fbe5674` | `6485ee7` | Ask for chest and belly in frame on the cue page |
| `e7a7d3f` | `46b79d1` | Place each G1 step at its own beep |
| `992601d` | `e495159` | Record the second G1 attempt: FAIL, 1 of 3 holds sharp |
| `3fd154f` | `d219b30` | Follow larger beep jumps and flag frozen video |
| `f929be2` | `c2546f5` | Record the third G1 attempt: FAIL, 0 of 3 holds sharp |
| `8a3c0d2` | `13a75c0` | Record attempt 2 again from its original file: FAIL, 0 of 3 holds sharp |
| `44a5a07` | `fad4d9e` | Build the app screens, with a recorded session for judges |
| `305a4ae` | `dda3cef` | Add a note under the scorecard explaining what the T2 runs showed |
| `7616be8` | `0a748d2` | Add proof scripts, and put the spec's code back as printed |
| `0b2006f` | `582964b` | Record T3, T4, U3, U4 and P1 to P4: all PASS |
| `1fa5fa8` | `edc6515` | Write the setup page, the DEV post and the video script |
| `7b226da` | `6a5cfa3` | Record W1: 0 banned words in 16 files |
| `0d8857e` | `63309be` | Add read-session, read-notes and check-tag, and generate evidence/README.md |
| `4c5899a` | `a279301` | Record O1 (FAIL) and name Keepstill in the post |
| `b9f31fa` | `0cb5da7` | Add the footage timings to the video script |
| `d6cc8e9` | `780dca1` | Restyle the app after the VitalScan imaging template |
| `3f46721` | `ae4b0ee` | Re-run the UI proofs on the new design: U3, U4, P1, P3, P4 PASS |
| `cc60919` | `d72c025` | Fit the compare screen in the window; add the narrated video cut |
| `b9925d2` | `2ad5d27` | Add a web build that plays the recorded session; deployed to Netlify |
| `3378a8e` | `310883f` | Rebuild the screens on VitalScan's design language, with motion |
| `7342f03` | `912c6e8` | Re-run U3, U4, P1, P3, P4, W1 on the new design: all PASS |
| `14c2e3e` | `930b9b4` | Fit the post to the DEV template; add a cover image |
| `6a189cb` | `aca5af5` | Post: images load from the public site; use the official prize category name |
| `fb3674f` | `0337870` | Add the YouTube title, description and chapters |
| `9d2def8` | `e4bfc56` | Add a landing page to the web build |
| `0f63d3f` | `f371115` | Landing page: keep the hero buttons above the fold |
| `978ef44` | `05c09d6` | Fix live-mode bugs found in the audit |
| `83b5591` | `4d4a3de` | Harden the main process; add screen tests b1 and sec |
| `0318695` | `a89bb3e` | Engine: reuse the picture work space; bit count from N |
| `164520f` | `4cac96b` | App page: labels at 16 px, screen-reader text, no sideways shift |
| `fc261af` | `4ddde5b` | Web build: complete from the repo, proof board from data, text fixes |
| `a27c7db` | `cbeb098` | Setup notes for the fixes; README links the demo video |
| `cb0e30c` | `777b7e3` | Re-run T3, T4, U3, U4, P1, P2, P3, P4, W1 on the fixed code: all PASS |
| `a3635b0` | `692e1d8` | Fix the final review's findings |
| `c217f06` | `c7da4ef` | p4: press Delete everything like a person, and check a double click does not delete |
| `e765120` | `d6fd975` | Re-run T4, U4, W1, U3, P1, P3, P4 on the final code |
