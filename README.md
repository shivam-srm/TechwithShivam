# Shivam Rai · Full-Stack Developer & AI Engineer

<img src="assets/portrait.webp" align="right" alt="Shivam Rai in red headphones" width="155">

This is my personal portfolio. Try a project, draw a number in the AI lab, or tap a key to see where I used a technology.

[Live portfolio](https://shivam-rai-portfolio.determinedpistachio8.chatgpt.site) · [Résumé](https://shivam-rai-portfolio.determinedpistachio8.chatgpt.site/Shivam_Resume.pdf) · [LinkedIn](https://www.linkedin.com/in/shivam-rai654/) · [GitHub](https://github.com/shivam-srm)

## Run locally

Use any static HTTP server. No build step, database or API key is required.

```sh
git clone https://github.com/shivam-srm/TechwithShivam.git
cd TechwithShivam
python3 -m http.server 8000
```

Open [localhost:8000](http://localhost:8000). On Windows, `py -m http.server 8000` works with the Python launcher. Use HTTP so the browser can load JavaScript modules and model weights.

## Explore

| Section | Try it |
| --- | --- |
| Intro | Drag the portrait sideways and release it. Tap to see the photo. Pause or change the rotating role. Open ShareVault or ReviewPilot directly from the introduction. |
| Selected work | Switch between **Covers** and **Interfaces**. Revoke access to a sample file in ShareVault, walk through a prepared ReviewPilot code review, search the Cognora notes or inspect Bloemed’s catalog preview. |
| AI playground | Draw a single digit, undo a stroke or cycle through examples. Compare the top three predictions. |
| Ask my portfolio | Ask “Where have you interned?” and follow the answer to the career timeline. The search ranks local notes by keyword rarity and spelling similarity. |
| Skills | Switch between AI engineering and full-stack development. Each keyboard key opens a project-specific explanation. |
| About | Expand milestones and internships for additional details and related work. |

The covers are custom 3D renders exported as transparent WebP files. A combination safe represents guest access, a cluster of keys represents code review, a notebook represents research and a tablet shows the catalog. Switch to **Interfaces** to see the UI previews. Both views open the same demos.

The intro attempts sound automatically. If the browser blocks audio, tap during the intro or use the waveform beside the role controls to replay it. Reduced motion skips the intro.

The project demos use local examples. The contact form opens an email draft in the visitor’s mail app. It does not submit messages to a backend.

## How the digit model works

The drawing pad resamples pen strokes, centres the drawing and produces a 28 × 28 input. A small neural network with 100 and 48 hidden units scores digits 0–9. The browser loads 84,324 bytes of quantized weights and biases from [digits.bin](assets/digits.bin). Inference runs on the device. Drawings and search queries stay in the browser.

The bundled model trained on 8,500 samples from the `mnist@1.1.0` dataset. After quantization it classified **1,434 of 1,500 held-out samples correctly (95.6%)**. Performance on freehand drawings can differ. The portfolio search uses curated answers and source links, with no hosted language model.

### Optional retraining

Use Python 3 and npm. The script replaces the bundled weights after the accuracy check passes. Run these commands from the repository root in a POSIX shell.

```sh
python3 -m venv .venv
. .venv/bin/activate
python -m pip install numpy scipy scikit-learn
samples=$(mktemp -d)
npm pack mnist@1.1.0 --pack-destination "$samples"
tar -xzf "$samples/mnist-1.1.0.tgz" -C "$samples"
OPENBLAS_NUM_THREADS=2 python tools/train_digits.py "$samples/package"
```

## Code map

- [index.html](index.html) holds the page content, timeline, dialogs and accessible controls.
- [style.css](style.css) and [experience.css](experience.css) define typography, responsive layouts, drawing controls and motion.
- [entrance.js](entrance.js), [puppet.js](puppet.js) and [scene.js](scene.js) animate the wordmark, portrait and keyboard. Three.js loads when WebGL 2 is available. CSS keeps the controls usable without WebGL.
- [site.js](site.js) handles navigation, project demos, role switching and contact. [interactions.js](interactions.js) handles section reveals, frosted transitions, magnetic buttons and touch feedback.
- [playground.js](playground.js), [digit-model.js](digit-model.js) and [portfolio-search.js](portfolio-search.js) implement the two local experiments.

## Deployment and checks

Static hosts can serve the repository root. For GitHub Pages, choose **Deploy from a branch**, then **main** and **/(root)** under Settings → Pages. All runtime paths are relative. Direct links include `#work`, `#project/sharevault`, `#project/reviewpilot`, `#playground`, `#ask`, `#skills`, `#milestones` and `#internships`.

Check narrow screens, keyboard navigation, reduced motion and WebGL fallback after visual changes. Test the résumé link, the first freehand stroke after an example, and the timeline link in search results.

## Credits

Local assets include [Three.js](assets/three-LICENSE.txt), [Archivo](assets/archivo-OFL.txt), [DM Sans](assets/dm-sans-OFL.txt), [Space Grotesk](assets/space-grotesk-OFL.txt), [icons](assets/icons/LICENSE.md) and a model trained with the [MNIST npm package](tools/mnist-LICENSE.txt). The portrait, photographs and résumé belong to Shivam Rai.
