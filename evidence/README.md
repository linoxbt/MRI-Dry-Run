# Evidence

Written by `npm run scorecard` from manifest.json. Nobody edits this folder by hand.

Rerun any proof with `npm run evidence -- <ID> "<command>"`. Failed runs stay; the manifest lists every run.

- T1: not run yet
- T2: `npx tsx scripts/gate.ts evidence/sessions/g1-video-2026-12-27T19-59-08-747Z.json`
- T3: `npx tsx scripts/time-rebuild.ts`
- T4: `npx vitest run`
- T5: not run yet
- U1: not run yet
- U2: not run yet
- U3: `xvfb-run -a -s "-screen 0 1280x800x24" node scripts/ui-proof.cjs u3`
- U4: `node scripts/contrast.mjs`
- O1: `node scripts/check-tag.mjs`
- O2: not run yet
- P1: `xvfb-run -a -s "-screen 0 1280x800x24" node scripts/ui-proof.cjs p1`
- P2: `npx vitest run test/privacy.test.ts --silent=false`
- P3: `xvfb-run -a -s "-screen 0 1280x800x24" node scripts/ui-proof.cjs p3`
- P4: `xvfb-run -a -s "-screen 0 1280x800x24" node scripts/ui-proof.cjs p4`
- R1: not run yet
- W1: `node scripts/check-words.mjs`

sessions/ holds raw breathing recordings of Lino. notes/ holds what Lino saw, in his words.
