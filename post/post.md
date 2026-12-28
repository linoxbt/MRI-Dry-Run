*This is a submission for the [Presage SmartSpectra SDK Challenge: Round Two](https://dev.to/challenges/presage-2026-12-09)*

## What I Built

MRI scans get partly redone when patients move or breathe at the wrong moment: in one hospital's week of exams, 19.8% had repeated sequences ([RSNA](https://www.rsna.org/news/2021/april/ydia-andre)).

MRI Dry Run is a desktop app for practising the breath-hold before a scan. You hear scanner noise and a voice says breathe in, breathe out, hold. While you hold, the app collects an invented body picture line by line from your chest movement, so if you breathe, you watch the picture smear.

Two things come close. MyMRI by Bayer gives timed breath-hold exercises at home, and its App Store listing mentions no camera or check on the hold. [Keepstill by 0xaje](https://dev.to/0xaje/keepstill-lets-you-practise-an-mri-scan-at-home-and-undo-a-head-turn-4okf), posted under this tag the same day, also builds a picture from webcam movement, mostly head movement, and lets you undo one movement. MRI Dry Run is only about the breath-hold: the scanner's breathe in, breathe out, hold, and a verdict on the picture.

## Demo

VIDEO LINK HERE

The voiceover is generated with Kokoro-82M (voice af_heart). The footage is the app playing my recorded session in real time.

You can play the recorded session in a browser at [mri-dry-run.netlify.app](https://mri-dry-run.netlify.app). The web page only replays my recorded breathing. Practice with your own webcam needs the desktop app, because the SmartSpectra SDK runs there.

Two tries from the recorded session:

![Breathing during the scan: ruined](https://mri-dry-run.netlify.app/post/still-ruined.png)

![Holding during the scan: some blur](https://mri-dry-run.netlify.app/post/still-hold.png)

## Code

[github.com/linoxbt/mri-dry-run](https://github.com/linoxbt/mri-dry-run)

The README is a scorecard. Every claim links to the raw output that proves it. It reads 9 of 17 proven today.

No key? Choose "Play a recorded session". It is labelled RECORDED SESSION, NOT LIVE throughout.

The look follows the design language of [VitalScan](https://www.framer.com/marketplace/templates/vitalscan/), a Framer template for an imaging clinic: its type, colours and motion, none of its files. Fonts are Manrope, Inter and IBM Plex Mono, bundled under the SIL Open Font License.

Credits: [Presage SmartSpectra](https://presagetech.com/smartspectra-sdk/) does the camera work. [DRY STATIC by chintanonweb](https://dev.to/chintanonweb/i-built-a-breath-hold-trainer-that-does-not-trust-the-stopwatch-4236) for its findings on how the signal settles at the start of a hold and on gaps in the signal.

## How It Responds to Human Signals

SmartSpectra gives me two breathing lines from the webcam, upper chest and belly, plus talking detection. A try ends as soon as it reports talking.

A 35-second warm-up learns the size of one normal breath. Then each sample becomes a shift:

1. Smooth the line over half a second.
2. Subtract where the chest was when the hold began. That reference follows the chest as it settles for 8 seconds, then freezes.
3. Divide by the size of a normal breath and multiply by 8 pixels, for illustration.

A scanner collects a picture as 256 lines of data over several seconds. Line k is collected at k/256 of the hold, shifted by your shift at that moment, and the picture is rebuilt with a 2D Fourier transform. Hold still and the lines agree. Breathe and they disagree, and the picture ghosts. There is no blur filter. If the signal stops or the view is bad for 1.5 seconds, the app says "I couldn't see your chest, so this try doesn't count" and never guesses.

**The hold test.** Before building screens I set a pass mark: in one recording, 2 of 3 holds score 0.80 or more and all 3 breathing runs score under 0.55. I have no webcam laptop yet, so I filmed myself on a phone and played the videos through SmartSpectra on a cloud machine, with talking detection off.

| Recording | Breathing runs | Holds | Result |
| --- | --- | --- | --- |
| 1 | no usable signal in the warm-up: chest not in frame | | FAIL |
| 2, compressed copy | 0.35, 0.43, 0.48 | none, 0.59, 0.80 | FAIL |
| 2, full-quality file | 0.29, 0.38, 0.38 | 0.44, 0.50, 0.65 | FAIL |
| 3 | 0.19, 0.26, 0.21 | 0.54, 0.36, 0.29 | FAIL |

Breathing ruined the picture in all 9 breathing runs that had a signal. A hold reached 0.80 once, on the compressed copy, and the same hold scored 0.65 on the full-quality file. The camera clearly sees breathing, but these recordings did not show a clean enough hold. Keepstill's author saw the same on a webcam: still holds overlapped with breaths. The README row stays FAIL with every run linked. A live webcam run will be added next to them.

## Prize Categories

Best Accessibility or Wellbeing Use.

It is for people with an MRI booked who want a private place to practise the hold. In one study of 126 patients, nurses checked practice holds by watching and feeling the belly. This lets you practise alone.

Text is large, with contrast of at least 7.5 to 1. Every voice line is also on screen, and the hold has a countdown. The whole run works from the keyboard. Scanner noise starts at 30% with mute and volume on screen before it plays. Results are three plain words and the seconds you held. There are no streaks, badges or rankings.

## Consent and Data Handling

**Consent.** The camera is off when the app opens. A consent screen says what it watches, what is saved and who should skip it. You tick a box to confirm you are the person in front of the camera. "Not now" always works.

**Storage.** The app does not save video. Breathing lines stay in memory. If you press Save, one JSON file with breathing lines, times and the picture score goes in the app folder on your computer.

**Sharing.** We send nothing to anyone. The SmartSpectra SDK contacts Presage to check the API key, device and usage, and to fetch its models.

**Retention and deletion.** A saved try stays until you press "Delete everything", which removes them all.

**The web page.** It replays my recorded session only. It turns the camera and microphone off, has no SmartSpectra key and stores nothing.

**SDK telemetry.** Off. We set enableTelemetry to false.

**AI services.** None. LLM Insights is not used.

**Recordings in the repo.** They are of me, published by my choice. Breathing lines only, no video.

**Limits.** This is practice with an invented picture. It makes no diagnosis or treatment claims and cannot tell you how a real scan will go.
