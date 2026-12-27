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
