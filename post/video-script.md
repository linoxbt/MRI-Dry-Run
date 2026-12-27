# Demo video script

About 2 minutes 15 seconds. No music. Add captions. Both scans run in real time and uncut. Label the one cut on screen.

There are two versions. Use the live one if you get a laptop with a webcam before you record. Otherwise use the recorded one, which can be made today.

## Recorded version (no webcam laptop)

The screen footage comes from the app playing the recorded session: your own breathing from the phone video, played through SmartSpectra. The red RECORDED SESSION, NOT LIVE banner and the status line stay on screen the whole time. Record your voice separately and lay it over.

| Time | Shot | Say |
| --- | --- | --- |
| 0:00 | The ruined picture, full screen | "One in five MRI exams at one hospital had to repeat part of the scan. This is what breathing does to the picture." |
| 0:12 | Consent screen. Show that "Turn on the camera" stays grey until the box is ticked | "The camera stays off until you agree. The picture is invented. It is not a scan of me." |
| 0:22 | Back to the first screen, then "Play a recorded session". Hold on the banner | "I don't have a webcam laptop yet. This is my own breathing, filmed on a phone and played through SmartSpectra." |
| 0:32 | Warm-up, with the label "30 seconds cut" | "It is learning how big my normal breath is." |
| 0:40 | First scan: Breathing run 1. Keep the status line and breathing line in view | Say nothing |
| 1:02 | Second scan: Hold 3 | Say nothing |
| 1:24 | Compare screen. Two seconds of silence | "Same person, same camera. On the right I held my breath. It came out blurred, not sharp. My holds on these recordings were not still enough." |
| 1:40 | Third try: Hold 1, which ends on "I couldn't see your chest" | "If it cannot see me, it says so. It never guesses." |
| 1:50 | Code: signal.ts, then scan.ts where each sample shifts a line | "SmartSpectra gives me my chest movement. Each line of the picture is shifted by it." |
| 2:03 | README scorecard: the T2 row and the note under it, then the Delete everything button | "Every claim has a file behind it. The hold test has failed so far, and the scorecard says so. This has not been tested with patients." |

Raw footage for this version was recorded from the app on 27 December: 2 minutes 23 seconds, real time, no cuts, no sound (the machine it was filmed on has no audio device, so add your voice and captions). It is not in the repo, because video files stay out of it. Where things happen in it:

| Footage time | What is on screen |
| --- | --- |
| 0:01 | First screen |
| 0:04 | Consent screen, "Turn on the camera" grey |
| 0:11 | Back to the first screen |
| 0:13 | Recorded session starts: banner and warm-up (cut about 30 s here and label it) |
| 0:48 | Ready screen |
| 0:52 to 1:13 | First scan, Breathing run 1, ends "Ruined. You held for 1 of 15 seconds." |
| 1:21 to 1:41 | Second scan, Hold 3, ends "Some blur. You held for 15 seconds." |
| 1:46 | Compare screen |
| 1:58 to 2:16 | Third try, Hold 1, ends "I couldn't see your chest, so this try doesn't count." |

The code and README shots at the end are not in the footage. Record those on your phone or with a screenshot.

Check before you record the voice:

- The results in the replay must match what you say. Breathing run 1 ends Ruined, Hold 3 ends Some blur, and Hold 1 ends on "I couldn't see your chest". Watch the footage before you record.
- Never say the hold came out sharp in this version. It did not.
- The contest asks for a video that clearly shows the SDK and the live signal. This version shows the SDK working on recorded breathing, and says so. Judges may score that lower than a live run.

### Narrated cut (made 27 December)

A finished cut of this version exists: 2 minutes 57 seconds, 1920 by 1080, with a voiceover and burned-in captions, and a caption file beside it. It is the uncut app footage from the table above (the warm-up is not cut), between a 13 second title card and a 22 second closing card in the app's own style. It has no code or README shots.

The voice is generated, not recorded: Kokoro-82M, voice af_heart, run on the build machine. Kokoro is not part of the app and is not in package.json. Say in the post that the voiceover is generated.

| Time | Over | Narration |
| --- | --- | --- |
| 0:01 | Title card | Many MRI scans ask you to hold your breath while the scanner builds the picture. If you breathe, the picture blurs. |
| 0:08 | Title card | MRI Dry Run lets you practise that hold at home, with a webcam. |
| 0:17 | App | First, a consent screen. The picture is invented, not a scan of you. Breathing is worked out on this computer, and nothing is saved unless you press Save. |
| 0:26 | App | This is a recorded session. It is Lino's own breathing, filmed on a phone and played through the SmartSpectra SDK. The banner says so the whole time. |
| 0:38 | App | During the warm-up, SmartSpectra reads the chest and the belly. The app learns the size of a normal breath, and follows whichever line moves more. |
| 0:48 | App | The readout shows the source, the signal, the hold length, and how many lines of the picture are collected. |
| 1:01 | App | Pick a hold length and a try. The app says: breathe in, breathe out, hold. |
| 1:11 | App | The picture is built from two hundred and fifty six lines, collected during the hold. Each line is shifted by how far the chest has moved. In this try, Lino kept breathing, so the lines land in different places. |
| 1:26 | App | Ruined. Breathing smeared the picture. |
| 1:34 | App | Now a real hold. |
| 1:40 | App | The chest barely moves, so the lines stack up. The app says, good, stay like that, and the countdown runs. |
| 1:54 | App | Some blur. Even the best recorded hold let a little movement in. |
| 1:60 | App | Compare puts two tries side by side: breathing on the left, the hold on the right. That difference is the point of the app: seeing what your own breath does to the picture. |
| 2:11 | App | Not every try can be scored. |
| 2:18 | App | If the camera loses the chest for more than a second and a half, the app says so and does not count the try, instead of guessing. |
| 2:36 | Closing card | Where it stands. On these phone recordings, breathing smeared the picture in nine runs out of nine. Only one hold of eight reached the sharp mark, and it did not hold up on the full-quality file. |
| 2:48 | Closing card | So the hold test is still marked as failed, until a live webcam run. This is practice only. Follow your clinic's instructions. |

The closing card shows: breathing runs that smeared, 9 of 9. Holds that came out sharp, 1 of 8, not on the full-quality file. Hold test (T2), FAIL until a live webcam run. Source of these runs, phone videos through SmartSpectra.

## Live version (laptop with a webcam)

This is the spec's shot list. Record it only on a machine the SDK supports.

| Time | Shot | Say |
| --- | --- | --- |
| 0:00 | The ruined picture, full screen | "One in five MRI exams at one hospital had to repeat part of the scan. This is what breathing does to the picture." |
| 0:12 | Consent screen, then the camera comes on | "The camera stays off until you agree. The picture is invented. It is not a scan of me." |
| 0:25 | Warm-up, with the label "30 seconds cut" | "It is learning how big my normal breath is." |
| 0:35 | First scan. Breathe normally. Keep the status line in view | Say nothing. Talking ends the try |
| 1:00 | Second scan. Hold for 15 seconds | Say nothing |
| 1:25 | Compare screen. Two seconds of silence | "Same person, same camera. I held my breath." Say this only if the second try really came out sharp. |
| 1:37 | Cover your chest during a third try | "If it cannot see me, it says so. It never guesses." |
| 1:50 | Code: signal.ts, then the line that shifts the data | "SmartSpectra gives me my chest movement. Each line of the picture is shifted by it." |
| 2:03 | README scorecard, then the Delete everything button | "Every claim has a file behind it. This has not been tested with patients." |

If you record live, run the hold test again first with `npx electron-vite dev -- --recorder`, then send me the session file so I can score it with the gate.

## Before you upload

- Keep the API key out of every frame: no .env file, no terminal that prints it.
- Captions on. No music.
- Upload to YouTube, public or unlisted, and put the link in the post and in scorecard.json.
